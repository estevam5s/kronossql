/**
 * KronosSQL Storage Engine
 * Handles data persistence, pages, WAL, and MVCC
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class Page {
    constructor(pageId = 0, pageSize = 16384) { // 16KB pages
        this.pageId = pageId;
        this.pageSize = pageSize;
        this.header = new PageHeader(pageId);
        this.slots = [];
        this.data = Buffer.alloc(pageSize);
        this.freeSpaceOffset = 96; // After header
        this.slotCount = 0;
    }

    static fromBuffer(buffer, pageId) {
        const page = new Page(pageId, buffer.length);
        page.data = buffer;
        page.header = PageHeader.fromBuffer(buffer.slice(0, 96));
        page.freeSpaceOffset = page.header.freeSpaceOffset;
        page.slotCount = page.header.slotCount;
        return page;
    }

    writeHeader() {
        this.header.freeSpaceOffset = this.freeSpaceOffset;
        this.header.slotCount = this.slotCount;
        this.header.writeToBuffer(this.data);
    }

    insertTuple(tuple) {
        const tupleData = this.serializeTuple(tuple);
        const requiredSpace = tupleData.length + 4; // 4 bytes for slot entry
        
        if (this.freeSpaceOffset + requiredSpace > this.pageSize - (this.slotCount * 4)) {
            throw new Error('Page full - cannot insert tuple');
        }
        
        // Write tuple data
        tupleData.copy(this.data, this.freeSpaceOffset);
        
        // Add slot entry (offset and length)
        const slotOffset = this.pageSize - ((this.slotCount + 1) * 4);
        this.data.writeUInt16LE(this.freeSpaceOffset, slotOffset);
        this.data.writeUInt16LE(tupleData.length, slotOffset + 2);
        
        this.freeSpaceOffset += tupleData.length;
        this.slotCount++;
        
        this.writeHeader();
        return this.slotCount - 1; // Return slot number
    }

    getTuple(slotNumber) {
        if (slotNumber >= this.slotCount) {
            throw new Error('Invalid slot number');
        }
        
        const slotOffset = this.pageSize - ((slotNumber + 1) * 4);
        const tupleOffset = this.data.readUInt16LE(slotOffset);
        const tupleLength = this.data.readUInt16LE(slotOffset + 2);
        
        const tupleData = this.data.slice(tupleOffset, tupleOffset + tupleLength);
        return this.deserializeTuple(tupleData);
    }

    serializeTuple(tuple) {
        // Simple serialization - JSON for PoC
        const jsonString = JSON.stringify(tuple);
        const buffer = Buffer.alloc(jsonString.length + 4);
        buffer.writeUInt32LE(jsonString.length, 0);
        buffer.write(jsonString, 4);
        return buffer;
    }

    deserializeTuple(buffer) {
        const length = buffer.readUInt32LE(0);
        const jsonString = buffer.slice(4, 4 + length).toString();
        return JSON.parse(jsonString);
    }

    getFreeSpoace() {
        return this.pageSize - this.freeSpaceOffset - (this.slotCount * 4);
    }
}

class PageHeader {
    constructor(pageId = 0) {
        this.magicNumber = 0x4B524F4E4F535351; // "KRONOSQL" in hex
        this.pageId = pageId;
        this.lsn = 0; // Log Sequence Number
        this.checksum = 0;
        this.pageType = 1; // 1 = data page, 2 = index page, 3 = meta page
        this.freeSpaceOffset = 96;
        this.slotCount = 0;
    }

    static fromBuffer(buffer) {
        const header = new PageHeader();
        header.magicNumber = buffer.readBigUInt64LE(0);
        header.pageId = buffer.readBigUInt64LE(8);
        header.lsn = buffer.readBigUInt64LE(16);
        header.checksum = buffer.readUInt32LE(24);
        header.pageType = buffer.readUInt32LE(28);
        header.freeSpaceOffset = buffer.readUInt32LE(32);
        header.slotCount = buffer.readUInt32LE(36);
        return header;
    }

    writeToBuffer(buffer) {
        buffer.writeBigUInt64LE(BigInt(this.magicNumber), 0);
        buffer.writeBigUInt64LE(BigInt(this.pageId), 8);
        buffer.writeBigUInt64LE(BigInt(this.lsn), 16);
        buffer.writeUInt32LE(this.checksum, 24);
        buffer.writeUInt32LE(this.pageType, 28);
        buffer.writeUInt32LE(this.freeSpaceOffset, 32);
        buffer.writeUInt32LE(this.slotCount, 36);
    }

    calculateChecksum(pageData) {
        return crypto.createHash('crc32').update(pageData.slice(28)).digest().readUInt32LE(0);
    }
}

class WALRecord {
    constructor(lsn, transactionId, type, pageId, data) {
        this.lsn = lsn;
        this.transactionId = transactionId;
        this.type = type; // INSERT, UPDATE, DELETE, COMMIT, ROLLBACK
        this.pageId = pageId;
        this.data = data;
        this.timestamp = Date.now();
    }

    serialize() {
        const record = {
            lsn: this.lsn,
            transactionId: this.transactionId,
            type: this.type,
            pageId: this.pageId,
            data: this.data,
            timestamp: this.timestamp
        };
        
        const jsonString = JSON.stringify(record);
        const buffer = Buffer.alloc(jsonString.length + 4);
        buffer.writeUInt32LE(jsonString.length, 0);
        buffer.write(jsonString, 4);
        return buffer;
    }

    static deserialize(buffer) {
        const length = buffer.readUInt32LE(0);
        const jsonString = buffer.slice(4, 4 + length).toString();
        const record = JSON.parse(jsonString);
        return new WALRecord(record.lsn, record.transactionId, record.type, 
                           record.pageId, record.data);
    }
}

class WALManager {
    constructor(walPath) {
        this.walPath = walPath;
        this.currentLSN = 0;
        this.walFile = null;
        this.buffer = [];
        this.bufferSize = 1024 * 1024; // 1MB buffer
    }

    initialize() {
        if (!fs.existsSync(this.walPath)) {
            fs.writeFileSync(this.walPath, '');
        }
        
        this.walFile = fs.openSync(this.walPath, 'a+');
        this.recoverLSN();
    }

    recoverLSN() {
        const stats = fs.statSync(this.walPath);
        if (stats.size === 0) {
            this.currentLSN = 0;
            return;
        }

        // Read last record to determine current LSN
        // Simplified - in production, would scan from end
        this.currentLSN = 0;
    }

    writeRecord(transactionId, type, pageId, data) {
        const lsn = ++this.currentLSN;
        const record = new WALRecord(lsn, transactionId, type, pageId, data);
        const serialized = record.serialize();
        
        fs.writeSync(this.walFile, serialized);
        fs.fsyncSync(this.walFile); // Force to disk
        
        return lsn;
    }

    replay() {
        // Read WAL and replay transactions
        console.log('Replaying WAL for crash recovery...');
        
        if (!fs.existsSync(this.walPath)) {
            return;
        }

        const walData = fs.readFileSync(this.walPath);
        let offset = 0;
        
        while (offset < walData.length) {
            const recordLength = walData.readUInt32LE(offset);
            const recordData = walData.slice(offset, offset + 4 + recordLength);
            const record = WALRecord.deserialize(recordData);
            
            console.log(`Replaying: LSN=${record.lsn}, Type=${record.type}, TxnID=${record.transactionId}`);
            
            // Apply record (simplified)
            // In production, would apply changes to pages
            
            offset += 4 + recordLength;
        }
        
        console.log('WAL replay completed');
    }

    checkpoint() {
        console.log('Creating checkpoint...');
        fs.fsyncSync(this.walFile);
        // In production, would flush dirty pages and truncate WAL
    }
}

class StorageEngine {
    constructor(dataPath) {
        this.dataPath = dataPath;
        this.pageSize = 16384; // 16KB
        this.pages = new Map();
        this.nextPageId = 0;
        this.walManager = new WALManager(path.join(dataPath, 'wal.log'));
        this.initialize();
    }

    initialize() {
        if (!fs.existsSync(this.dataPath)) {
            fs.mkdirSync(this.dataPath, { recursive: true });
        }
        
        this.walManager.initialize();
        this.walManager.replay();
        this.loadPages();
    }

    loadPages() {
        const dataFile = path.join(this.dataPath, 'data.kdb');
        
        if (!fs.existsSync(dataFile)) {
            return;
        }

        const data = fs.readFileSync(dataFile);
        let offset = 0;
        let pageId = 0;
        
        while (offset < data.length) {
            const pageData = data.slice(offset, offset + this.pageSize);
            const page = Page.fromBuffer(pageData, pageId);
            this.pages.set(pageId, page);
            
            offset += this.pageSize;
            pageId++;
        }
        
        this.nextPageId = pageId;
    }

    savePages() {
        const dataFile = path.join(this.dataPath, 'data.kdb');
        const pageBuffers = [];
        
        for (let i = 0; i < this.nextPageId; i++) {
            const page = this.pages.get(i);
            if (page) {
                pageBuffers.push(page.data);
            } else {
                // Empty page
                pageBuffers.push(Buffer.alloc(this.pageSize));
            }
        }
        
        const allData = Buffer.concat(pageBuffers);
        fs.writeFileSync(dataFile, allData);
    }

    insertRecord(tableId, record) {
        // Find page with space or create new one
        let targetPage = null;
        
        for (const [pageId, page] of this.pages) {
            if (page.getFreeSpoace() >= 1000) { // Rough estimate
                targetPage = page;
                break;
            }
        }
        
        if (!targetPage) {
            targetPage = new Page(this.nextPageId++, this.pageSize);
            this.pages.set(targetPage.pageId, targetPage);
        }
        
        // Log to WAL first
        this.walManager.writeRecord(0, 'INSERT', targetPage.pageId, record);
        
        // Insert into page
        const slotNumber = targetPage.insertTuple(record);
        
        return { pageId: targetPage.pageId, slotNumber };
    }

    getRecord(pageId, slotNumber) {
        const page = this.pages.get(pageId);
        if (!page) {
            throw new Error(`Page ${pageId} not found`);
        }
        
        return page.getTuple(slotNumber);
    }

    scanTable(tableId) {
        const records = [];
        
        for (const [pageId, page] of this.pages) {
            for (let slot = 0; slot < page.slotCount; slot++) {
                try {
                    const record = page.getTuple(slot);
                    records.push({ pageId, slotNumber: slot, data: record });
                } catch (error) {
                    // Skip invalid slots
                }
            }
        }
        
        return records;
    }

    checkpoint() {
        this.walManager.checkpoint();
        this.savePages();
    }

    close() {
        this.checkpoint();
        if (this.walManager.walFile) {
            fs.closeSync(this.walManager.walFile);
        }
    }
}

module.exports = { StorageEngine, Page, PageHeader, WALManager, WALRecord };
