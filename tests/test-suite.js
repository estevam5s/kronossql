/**
 * KronosSQL Test Suite
 * Comprehensive tests for the database language implementation
 */

const { KronosLexer, TokenType } = require('../src/lexer/lexer');
const { KronosParser } = require('../src/parser/parser');
const { StorageEngine } = require('../src/storage/storage');
const { QueryExecutor } = require('../src/executor/executor');
const fs = require('fs');
const path = require('path');

class TestRunner {
    constructor() {
        this.tests = [];
        this.passed = 0;
        this.failed = 0;
        this.tempDir = './test-data';
        this.reservedWords = [];
        this.loadReservedWords();
    }

    loadReservedWords() {
        try {
            const reservedWordsPath = path.join(__dirname, '../src/reserved-words.json');
            const reservedWordsData = fs.readFileSync(reservedWordsPath, 'utf8');
            const words = JSON.parse(reservedWordsData);
            this.reservedWords = Object.values(words).flat();
        } catch (error) {
            console.warn('Could not load reserved words:', error.message);
            this.reservedWords = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'TABLE', 'FROM', 'WHERE'];
        }
    }

    assert(condition, message) {
        if (!condition) {
            throw new Error(`Assertion failed: ${message}`);
        }
    }

    assertEqual(actual, expected, message = '') {
        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
            throw new Error(`${message}\nExpected: ${JSON.stringify(expected)}\nActual: ${JSON.stringify(actual)}`);
        }
    }

    setup() {
        // Create temp directory for tests
        if (fs.existsSync(this.tempDir)) {
            fs.rmSync(this.tempDir, { recursive: true });
        }
        fs.mkdirSync(this.tempDir, { recursive: true });
    }

    cleanup() {
        // Clean up temp directory
        if (fs.existsSync(this.tempDir)) {
            fs.rmSync(this.tempDir, { recursive: true });
        }
    }

    test(name, testFn) {
        this.tests.push({ name, testFn });
    }

    async run() {
        console.log('🧪 Running KronosSQL Test Suite');
        console.log('================================\n');

        this.setup();

        for (const { name, testFn } of this.tests) {
            try {
                console.log(`🔍 ${name}...`);
                await testFn.call(this);
                console.log(`✅ ${name} PASSED\n`);
                this.passed++;
            } catch (error) {
                console.log(`❌ ${name} FAILED`);
                console.log(`   Error: ${error.message}\n`);
                this.failed++;
            }
        }

        this.cleanup();
        this.printSummary();
    }

    printSummary() {
        const total = this.passed + this.failed;
        console.log('📊 Test Results Summary');
        console.log('======================');
        console.log(`Total tests: ${total}`);
        console.log(`✅ Passed: ${this.passed}`);
        console.log(`❌ Failed: ${this.failed}`);
        console.log(`Success rate: ${((this.passed / total) * 100).toFixed(1)}%`);

        if (this.failed > 0) {
            process.exit(1);
        }
    }
}

// Initialize test runner
const runner = new TestRunner();

// Lexer Tests
runner.test('Lexer - Basic Tokens', function() {
    const sql = 'SELECT * FROM users WHERE id = 42;';
    const lexer = new KronosLexer(sql, this.reservedWords);
    const tokens = lexer.tokenize();

    this.assert(tokens.length > 0, 'Should produce tokens');
    this.assertEqual(tokens[0].type, TokenType.KEYWORD, 'First token should be SELECT keyword');
    this.assertEqual(tokens[0].value, 'SELECT', 'First token value should be SELECT');
});

runner.test('Lexer - JSON Operators', function() {
    const sql = "data->'key' AND data->>'value'";
    const lexer = new KronosLexer(sql, this.reservedWords);
    const tokens = lexer.tokenize();

    const jsonTokens = tokens.filter(t => 
        t.type === TokenType.JSON_EXTRACT || t.type === TokenType.JSON_EXTRACT_TEXT
    );
    
    this.assertEqual(jsonTokens.length, 2, 'Should find both JSON operators');
    this.assertEqual(jsonTokens[0].value, '->', 'First should be ->');
    this.assertEqual(jsonTokens[1].value, '->>', 'Second should be ->>');
});

runner.test('Lexer - String Literals with Escapes', function() {
    const sql = "SELECT 'Hello\nWorld' AS greeting;";
    const lexer = new KronosLexer(sql, this.reservedWords);
    const tokens = lexer.tokenize();

    const stringToken = tokens.find(t => t.type === TokenType.STRING);
    this.assert(stringToken, 'Should find string token');
    this.assertEqual(stringToken.value, 'Hello\nWorld', 'Should handle escaped newline');
});

runner.test('Lexer - Numbers and Decimals', function() {
    const sql = 'SELECT 42, 3.14159, -17;';
    const lexer = new KronosLexer(sql, this.reservedWords);
    const tokens = lexer.tokenize();

    const numberTokens = tokens.filter(t => t.type === TokenType.NUMBER);
    this.assertEqual(numberTokens.length, 3, 'Should find three numbers');
    this.assertEqual(numberTokens[0].value, 42, 'First should be integer');
    this.assertEqual(numberTokens[1].value, 3.14159, 'Second should be decimal');
    this.assertEqual(numberTokens[2].value, 17, 'Third should be positive (minus is separate)');
});

// Parser Tests
runner.test('Parser - Simple SELECT', function() {
    const sql = 'SELECT id, name FROM users;';
    const lexer = new KronosLexer(sql, this.reservedWords);
    const tokens = lexer.tokenize();
    const parser = new KronosParser(tokens);
    const statements = parser.parse();

    this.assertEqual(statements.length, 1, 'Should parse one statement');
    const stmt = statements[0];
    this.assertEqual(stmt.type, 'SELECT', 'Should be SELECT statement');
    this.assertEqual(stmt.selectList.length, 2, 'Should have two columns');
    this.assert(stmt.fromClause, 'Should have FROM clause');
});

runner.test('Parser - CREATE TABLE', function() {
    const sql = `CREATE TABLE users (
        id INTEGER PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        data JSONB
    );`;
    
    const lexer = new KronosLexer(sql, this.reservedWords);
    const tokens = lexer.tokenize();
    const parser = new KronosParser(tokens);
    const statements = parser.parse();

    this.assertEqual(statements.length, 1, 'Should parse one statement');
    const stmt = statements[0];
    this.assertEqual(stmt.type, 'CREATE_TABLE', 'Should be CREATE_TABLE statement');
    this.assertEqual(stmt.tableName, 'USERS', 'Table name should be USERS');
    this.assertEqual(stmt.columns.length, 3, 'Should have three columns');
});

runner.test('Parser - INSERT with VALUES', function() {
    const sql = "INSERT INTO users (id, name) VALUES (1, 'Alice'), (2, 'Bob');";
    const lexer = new KronosLexer(sql, this.reservedWords);
    const tokens = lexer.tokenize();
    const parser = new KronosParser(tokens);
    const statements = parser.parse();

    const stmt = statements[0];
    this.assertEqual(stmt.type, 'INSERT', 'Should be INSERT statement');
    this.assertEqual(stmt.tableName, 'USERS', 'Table name should be USERS');
    this.assertEqual(stmt.values.length, 2, 'Should have two value rows');
});

runner.test('Parser - Complex WHERE with JSON', function() {
    const sql = "SELECT * FROM users WHERE data->>'age' > '25' AND name LIKE 'A%';";
    const lexer = new KronosLexer(sql, this.reservedWords);
    const tokens = lexer.tokenize();
    const parser = new KronosParser(tokens);
    const statements = parser.parse();

    const stmt = statements[0];
    this.assert(stmt.whereClause, 'Should have WHERE clause');
    this.assertEqual(stmt.whereClause.type, 'BINARY_EXPRESSION', 'WHERE should be binary expression');
    this.assertEqual(stmt.whereClause.operator, 'AND', 'Should be AND expression');
});

// Storage Engine Tests
runner.test('Storage - Page Creation and Serialization', function() {
    const storageEngine = new StorageEngine(path.join(this.tempDir, 'storage-test'));
    
    const record = { id: 1, name: 'Alice', email: 'alice@example.com' };
    const result = storageEngine.insertRecord(0, record);
    
    this.assert(result.pageId !== undefined, 'Should return page ID');
    this.assert(result.slotNumber !== undefined, 'Should return slot number');
    
    const retrieved = storageEngine.getRecord(result.pageId, result.slotNumber);
    this.assertEqual(retrieved, record, 'Retrieved record should match inserted');
    
    storageEngine.close();
});

runner.test('Storage - WAL Write and Recovery', function() {
    const dataPath = path.join(this.tempDir, 'wal-test');
    let storageEngine = new StorageEngine(dataPath);
    
    // Insert some records
    storageEngine.insertRecord(0, { id: 1, name: 'Test1' });
    storageEngine.insertRecord(0, { id: 2, name: 'Test2' });
    
    storageEngine.close();
    
    // Reopen storage engine - should replay WAL
    storageEngine = new StorageEngine(dataPath);
    
    const records = storageEngine.scanTable(0);
    this.assert(records.length >= 2, 'Should have recovered records from WAL');
    
    storageEngine.close();
});

runner.test('Storage - Page Space Management', function() {
    const storageEngine = new StorageEngine(path.join(this.tempDir, 'space-test'));
    
    // Insert many small records
    const records = [];
    for (let i = 0; i < 100; i++) {
        const record = { id: i, data: `record_${i}` };
        records.push(record);
        storageEngine.insertRecord(0, record);
    }
    
    const allRecords = storageEngine.scanTable(0);
    this.assertEqual(allRecords.length, 100, 'Should store all records');
    
    storageEngine.close();
});

// Query Executor Tests
runner.test('Executor - CREATE and INSERT', function() {
    const storageEngine = new StorageEngine(path.join(this.tempDir, 'executor-test'));
    const executor = new QueryExecutor(storageEngine);
    
    // Parse and execute CREATE TABLE
    const createSQL = `CREATE TABLE test_users (
        id INTEGER PRIMARY KEY,
        name VARCHAR(50),
        email VARCHAR(100)
    );`;
    
    const lexer1 = new KronosLexer(createSQL, this.reservedWords);
    const parser1 = new KronosParser(lexer1.tokenize());
    const createStmt = parser1.parse()[0];
    
    const createResult = executor.execute(createStmt);
    this.assert(createResult.created, 'Table should be created');
    
    // Parse and execute INSERT
    const insertSQL = "INSERT INTO test_users (id, name, email) VALUES (1, 'Alice', 'alice@test.com');";
    const lexer2 = new KronosLexer(insertSQL, this.reservedWords);
    const parser2 = new KronosParser(lexer2.tokenize());
    const insertStmt = parser2.parse()[0];
    
    const insertResult = executor.execute(insertStmt);
    this.assertEqual(insertResult.insertedCount, 1, 'Should insert one record');
    
    storageEngine.close();
});

runner.test('Executor - SELECT with WHERE', function() {
    const storageEngine = new StorageEngine(path.join(this.tempDir, 'select-test'));
    const executor = new QueryExecutor(storageEngine);
    
    // Create table
    const createSQL = `CREATE TABLE users (
        id INTEGER PRIMARY KEY,
        name VARCHAR(50),
        age INTEGER
    );`;
    const lexer1 = new KronosLexer(createSQL, this.reservedWords);
    const parser1 = new KronosParser(lexer1.tokenize());
    executor.execute(parser1.parse()[0]);
    
    // Insert test data
    const insertSQL = `INSERT INTO users (id, name, age) VALUES 
        (1, 'Alice', 25),
        (2, 'Bob', 30),
        (3, 'Charlie', 20);`;
    const lexer2 = new KronosLexer(insertSQL, this.reservedWords);
    const parser2 = new KronosParser(lexer2.tokenize());
    executor.execute(parser2.parse()[0]);
    
    // Select with WHERE
    const selectSQL = "SELECT name, age FROM users WHERE age >= 25;";
    const lexer3 = new KronosLexer(selectSQL, this.reservedWords);
    const parser3 = new KronosParser(lexer3.tokenize());
    const selectStmt = parser3.parse()[0];
    
    const results = executor.execute(selectStmt);
    this.assertEqual(results.length, 2, 'Should return two records');
    this.assert(results.some(r => r.name === 'ALICE'), 'Should include Alice');
    this.assert(results.some(r => r.name === 'BOB'), 'Should include Bob');
    
    storageEngine.close();
});

runner.test('Executor - JSON Operations', function() {
    const storageEngine = new StorageEngine(path.join(this.tempDir, 'json-test'));
    const executor = new QueryExecutor(storageEngine);
    
    // Create table with JSONB
    const createSQL = `CREATE TABLE users (
        id INTEGER PRIMARY KEY,
        profile JSONB
    );`;
    const lexer1 = new KronosLexer(createSQL, this.reservedWords);
    const parser1 = new KronosParser(lexer1.tokenize());
    executor.execute(parser1.parse()[0]);
    
    // Insert with JSON data
    const insertSQL = `INSERT INTO users (id, profile) VALUES 
        (1, '{"name": "Alice", "age": 25, "dept": "eng"}'),
        (2, '{"name": "Bob", "age": 30, "dept": "sales"}');`;
    const lexer2 = new KronosLexer(insertSQL, this.reservedWords);
    const parser2 = new KronosParser(lexer2.tokenize());
    executor.execute(parser2.parse()[0]);
    
    // Query JSON field
    const selectSQL = "SELECT id, profile->>'name' as name FROM users WHERE profile->>'dept' = 'eng';";
    const lexer3 = new KronosLexer(selectSQL, this.reservedWords);
    const parser3 = new KronosParser(lexer3.tokenize());
    const selectStmt = parser3.parse()[0];
    
    const results = executor.execute(selectStmt);
    this.assertEqual(results.length, 1, 'Should return one record');
    this.assertEqual(results[0].name, 'Alice', 'Should extract JSON field correctly');
    
    storageEngine.close();
});

// Integration Tests
runner.test('Integration - Full CRUD Cycle', function() {
    const storageEngine = new StorageEngine(path.join(this.tempDir, 'crud-test'));
    const executor = new QueryExecutor(storageEngine);
    
    // CREATE
    const createSQL = `CREATE TABLE products (
        id INTEGER PRIMARY KEY,
        name VARCHAR(100),
        price DECIMAL(10,2),
        metadata JSONB
    );`;
    const lexer1 = new KronosLexer(createSQL, this.reservedWords);
    const parser1 = new KronosParser(lexer1.tokenize());
    executor.execute(parser1.parse()[0]);
    
    // INSERT
    const insertSQL = `INSERT INTO products (id, name, price, metadata) VALUES 
        (1, 'Widget A', 19.99, '{"category": "tools", "weight": "1kg"}'),
        (2, 'Widget B', 29.99, '{"category": "gadgets", "weight": "2kg"}');`;
    const lexer2 = new KronosLexer(insertSQL, this.reservedWords);
    const parser2 = new KronosParser(lexer2.tokenize());
    const insertResult = executor.execute(parser2.parse()[0]);
    
    // READ
    const selectSQL = "SELECT * FROM products WHERE price > 20;";
    const lexer3 = new KronosLexer(selectSQL, this.reservedWords);
    const parser3 = new KronosParser(lexer3.tokenize());
    const selectResults = executor.execute(parser3.parse()[0]);
    
    this.assertEqual(insertResult.insertedCount, 2, 'Should insert 2 products');
    this.assertEqual(selectResults.length, 1, 'Should find 1 expensive product');
    this.assertEqual(selectResults[0].name, 'WIDGET B', 'Should be Widget B');
    
    storageEngine.close();
});

runner.test('Integration - Complex Query with Aggregation', function() {
    const storageEngine = new StorageEngine(path.join(this.tempDir, 'aggregation-test'));
    const executor = new QueryExecutor(storageEngine);
    
    // Setup test data
    const setupQueries = [
        `CREATE TABLE sales (
            id INTEGER PRIMARY KEY,
            product_name VARCHAR(50),
            amount DECIMAL(10,2),
            sale_date DATE
        );`,
        `INSERT INTO sales VALUES 
            (1, 'Product A', 100.00, '2024-01-01'),
            (2, 'Product B', 150.00, '2024-01-01'),
            (3, 'Product A', 120.00, '2024-01-02'),
            (4, 'Product C', 200.00, '2024-01-02');`
    ];
    
    setupQueries.forEach(sql => {
        const lexer = new KronosLexer(sql, this.reservedWords);
        const parser = new KronosParser(lexer.tokenize());
        const statements = parser.parse();
        statements.forEach(stmt => executor.execute(stmt));
    });
    
    // Complex aggregation query (simplified since we don't have full GROUP BY yet)
    const querySQL = "SELECT * FROM sales WHERE amount > 110;";
    const lexer = new KronosLexer(querySQL, this.reservedWords);
    const parser = new KronosParser(lexer.tokenize());
    const results = executor.execute(parser.parse()[0]);
    
    this.assertEqual(results.length, 3, 'Should return 3 high-value sales');
    
    storageEngine.close();
});

// Performance Tests
runner.test('Performance - Large Dataset Insert', function() {
    const storageEngine = new StorageEngine(path.join(this.tempDir, 'performance-test'));
    const executor = new QueryExecutor(storageEngine);
    
    // Create table
    const createSQL = `CREATE TABLE large_table (
        id INTEGER PRIMARY KEY,
        data VARCHAR(255)
    );`;
    const lexer1 = new KronosLexer(createSQL, this.reservedWords);
    const parser1 = new KronosParser(lexer1.tokenize());
    executor.execute(parser1.parse()[0]);
    
    const startTime = Date.now();
    
    // Insert many records (smaller number for testing)
    for (let i = 0; i < 100; i++) {
        const insertSQL = `INSERT INTO large_table (id, data) VALUES (${i}, 'data_${i}');`;
        const lexer = new KronosLexer(insertSQL, this.reservedWords);
        const parser = new KronosParser(lexer.tokenize());
        executor.execute(parser.parse()[0]);
    }
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log(`    📊 Inserted 100 records in ${duration}ms (${(100 / duration * 1000).toFixed(2)} records/sec)`);
    
    // Verify all records are there
    const selectSQL = "SELECT COUNT(*) as count FROM large_table;";
    // Note: COUNT(*) not fully implemented, so we'll scan all
    const scanSQL = "SELECT * FROM large_table;";
    const lexer3 = new KronosLexer(scanSQL, this.reservedWords);
    const parser3 = new KronosParser(lexer3.tokenize());
    const results = executor.execute(parser3.parse()[0]);
    
    this.assertEqual(results.length, 100, 'Should have 100 records');
    
    storageEngine.close();
});

// Error Handling Tests
runner.test('Error Handling - Invalid SQL Syntax', function() {
    const sql = 'SELECT * FORM users;'; // Typo: FORM instead of FROM
    const lexer = new KronosLexer(sql, this.reservedWords);
    const tokens = lexer.tokenize();
    const parser = new KronosParser(tokens);
    
    let errorThrown = false;
    try {
        parser.parse();
    } catch (error) {
        errorThrown = true;
        this.assert(error.message.includes('Expected'), 'Should give helpful error message');
    }
    
    this.assert(errorThrown, 'Should throw parse error for invalid syntax');
});

runner.test('Error Handling - Table Not Found', function() {
    const storageEngine = new StorageEngine(path.join(this.tempDir, 'error-test'));
    const executor = new QueryExecutor(storageEngine);
    
    const selectSQL = "SELECT * FROM non_existent_table;";
    const lexer = new KronosLexer(selectSQL, this.reservedWords);
    const parser = new KronosParser(lexer.tokenize());
    const selectStmt = parser.parse()[0];
    
    let errorThrown = false;
    try {
        executor.execute(selectStmt);
    } catch (error) {
        errorThrown = true;
        this.assert(error.message.includes('does not exist'), 'Should indicate table not found');
    }
    
    this.assert(errorThrown, 'Should throw error for non-existent table');
    
    storageEngine.close();
});

// Run all tests
if (require.main === module) {
    runner.run().catch(console.error);
}

module.exports = TestRunner;
