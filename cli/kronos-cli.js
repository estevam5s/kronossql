#!/usr/bin/env node

/**
 * KronosSQL CLI - Interactive Database Shell
 */

const readline = require('readline');
const fs = require('fs');
const path = require('path');

const { KronosLexer } = require('../src/lexer/lexer');
const { KronosParser } = require('../src/parser/parser');
const { StorageEngine } = require('../src/storage/storage');
const { QueryExecutor } = require('../src/executor/executor');

class KronosSQL_CLI {
    constructor() {
        this.dataPath = './kronos-data';
        this.storageEngine = null;
        this.executor = null;
        this.rl = null;
        this.reservedWords = [];
        
        this.initialize();
    }

    initialize() {
        console.log('🚀 KronosSQL Database System v1.0.0');
        console.log('=====================================');
        
        // Load reserved words
        try {
            const reservedWordsPath = path.join(__dirname, '../src/reserved-words.json');
            const reservedWordsData = fs.readFileSync(reservedWordsPath, 'utf8');
            const words = JSON.parse(reservedWordsData);
            this.reservedWords = Object.values(words).flat();
            console.log(`📚 Loaded ${this.reservedWords.length} reserved words`);
        } catch (error) {
            console.warn('⚠️  Could not load reserved words:', error.message);
            this.reservedWords = [];
        }
        
        // Initialize storage engine
        console.log(`💾 Initializing storage engine at: ${this.dataPath}`);
        this.storageEngine = new StorageEngine(this.dataPath);
        this.executor = new QueryExecutor(this.storageEngine);
        
        // Setup readline interface
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
            prompt: 'kronosql> '
        });
        
        console.log('Database system initialized');
        console.log('💡 Type .help for help, .exit to quit');
        console.log('');
    }

    start() {
        this.rl.prompt();
        
        this.rl.on('line', (input) => {
            this.handleInput(input.trim());
            this.rl.prompt();
        });
        
        this.rl.on('close', () => {
            this.shutdown();
        });
        
        // Handle Ctrl+C
        process.on('SIGINT', () => {
            console.log('\n👋 Goodbye!');
            this.shutdown();
        });
    }

    handleInput(input) {
        if (!input) return;
        
        try {
            // Handle meta commands
            if (input.startsWith('.')) {
                this.handleMetaCommand(input);
                return;
            }
            
            // Execute SQL
            this.executeSQL(input);
            
        } catch (error) {
            console.error(`Error: ${error.message}`);
        }
    }

    handleMetaCommand(command) {
        const parts = command.split(' ');
        const cmd = parts[0];
        
        switch (cmd) {
            case '.help':
                this.showHelp();
                break;
                
            case '.exit':
            case '.quit':
                console.log('👋 Goodbye!');
                this.shutdown();
                break;
                
            case '.tables':
                this.showTables();
                break;
                
            case '.schema':
                const tableName = parts[1];
                this.showSchema(tableName);
                break;
                
            case '.stats':
                this.showStatistics();
                break;
                
            case '.load':
                const filename = parts[1];
                if (filename) {
                    this.loadFile(filename);
                } else {
                    console.log('Usage: .load <filename>');
                }
                break;
                
            case '.checkpoint':
                this.storageEngine.checkpoint();
                console.log('Checkpoint completed');
                break;
                
            case '.explain':
                const sql = parts.slice(1).join(' ');
                this.explainQuery(sql);
                break;
                
            default:
                console.log(`Unknown command: ${cmd}`);
                console.log('Type .help for available commands');
        }
    }

    executeSQL(sql) {
        const startTime = Date.now();
        
        try {
            // Tokenize
            const lexer = new KronosLexer(sql, this.reservedWords);
            const tokens = lexer.tokenize();
            
            // Parse
            const parser = new KronosParser(tokens);
            const statements = parser.parse();
            
            if (statements.length === 0) {
                console.log('No statements to execute');
                return;
            }
            
            // Execute each statement
            for (const statement of statements) {
                const result = this.executor.execute(statement);
                this.displayResult(result, statement);
            }
            
            const endTime = Date.now();
            console.log(`Execution time: ${endTime - startTime}ms`);
            
        } catch (error) {
            console.error(`SQL Error: ${error.message}`);
        }
    }

    displayResult(result, statement) {
        if (!result) {
            console.log('Query executed successfully');
            return;
        }
        
        if (Array.isArray(result)) {
            // SELECT result
            if (result.length === 0) {
                console.log('No rows returned');
                return;
            }
        } else {
            console.log('Operation completed');
            console.log(result);
        }
    }

    showHelp() {
        console.log(`
==================

Meta Commands:
  .help                 Show this help
  .exit, .quit         Exit KronosSQL
  .tables              List all tables
  .schema [table]      Show table schema
  .stats               Show database statistics
  .load <file>         Load and execute SQL file
  .checkpoint          Force database checkpoint
  .explain <sql>       Explain query execution plan

SQL Examples:
  CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(255),
    data JSONB
  ) TTL_SECONDS = 3600;
  
  INSERT INTO users (id, name, email) 
  VALUES (1, 'John Doe', 'john@example.com');
  
  SELECT * FROM users WHERE name LIKE 'John%';
  
  SELECT data->>'department' as dept FROM users;

KronosSQL Extensions:
  - JSONB support with -> and ->> operators
  - TTL_SECONDS for automatic expiration
  - SHARD_KEY for horizontal partitioning
  - PARTITION_BY for data distribution
  - STORAGE_ENGINE options (ROWSTORE, COLUMNSTORE, HYBRID)

Full documentation: https://github.com/kronosql/docs
        `);
    }

    showTables() {
        const tables = Array.from(this.executor.context.tables.keys());
        
        if (tables.length === 0) {
            console.log('No tables found');
            return;
        }
        
        console.log('Tables:');
        tables.forEach(table => {
            console.log(`  ${table}`);
        });
    }

    showSchema(tableName) {
        if (!tableName) {
            console.log('Usage: .schema <table_name>');
            return;
        }
        
        try {
            const table = this.executor.context.getTable(tableName);
            
            console.log(`Schema for table '${tableName}':`);
            console.log('==========================================');
            console.log(`Table ID: ${table.tableId}`);
            console.log(`Columns (${table.columns.length}):`);
            
            table.columns.forEach(column => {
                const constraints = column.constraints.length > 0 ? 
                    ` [${column.constraints.join(', ')}]` : '';
                console.log(`  ${column.name} ${column.dataType.name}${constraints}`);
            });
            
            if (Object.keys(table.options).length > 0) {
                console.log('Options:');
                Object.entries(table.options).forEach(([key, value]) => {
                    console.log(`  🔧 ${key}: ${value}`);
                });
            }
            
        } catch (error) {
            console.log(`${error.message}`);
        }
    }

    showStatistics() {
        const stats = this.executor.getStatistics();
        
        console.log('Database Statistics:');
        console.log('=======================');
        console.log(`Queries executed: ${stats.queriesExecuted}`);
        console.log(`Rows read: ${stats.rowsRead}`);
        console.log(`Rows modified: ${stats.rowsModified}`);
        
        // Storage statistics
        console.log(`Storage pages: ${this.storageEngine.pages.size}`);
        console.log(`Next page ID: ${this.storageEngine.nextPageId}`);
        console.log(`Data path: ${this.storageEngine.dataPath}`);
    }

    loadFile(filename) {
        try {
            if (!fs.existsSync(filename)) {
                console.log(`File not found: ${filename}`);
                return;
            }
            
            const content = fs.readFileSync(filename, 'utf8');
            const statements = content.split(';').filter(stmt => stmt.trim());
            
            console.log(`Loading ${statements.length} statements from ${filename}...`);
            
            for (let i = 0; i < statements.length; i++) {
                const statement = statements[i].trim();
                if (statement) {
                    console.log(`\nExecuting statement ${i + 1}:`);
                    console.log(statement);
                    this.executeSQL(statement);
                }
            }
            
            console.log(`File ${filename} loaded successfully`);
            
        } catch (error) {
            console.log(`Error loading file: ${error.message}`);
        }
    }

    explainQuery(sql) {
        if (!sql) {
            console.log('Usage: .explain <sql_query>');
            return;
        }
        
        try {
            console.log('Query Execution Plan:');
            console.log('========================');
            
            // Tokenize and parse
            const lexer = new KronosLexer(sql, this.reservedWords);
            const tokens = lexer.tokenize();
            const parser = new KronosParser(tokens);
            const statements = parser.parse();
            
            if (statements.length === 0) {
                console.log('⚠️  No statements to analyze');
                return;
            }
            
            const statement = statements[0];
            console.log(`Query Type: ${statement.type}`);
            
            if (statement.type === 'SELECT') {
                console.log(`Table: ${statement.fromClause.name || 'Unknown'}`);
                console.log(`Columns: ${statement.selectList.length} selected`);
                console.log(`WHERE clause: ${statement.whereClause ? 'Yes' : 'No'}`);
                console.log(`ORDER BY: ${statement.orderByClause ? 'Yes' : 'No'}`);
                console.log(`LIMIT: ${statement.limitClause ? 'Yes' : 'No'}`);
                console.log('Execution Strategy: Full Table Scan (no indexes in PoC)');
                
                if (statement.whereClause) {
                    console.log('Filter Conditions: Applied after scan');
                }
            }
            
            console.log('Note: This is a simplified PoC execution plan');
            
        } catch (error) {
            console.log(`Error analyzing query: ${error.message}`);
        }
    }

    shutdown() {
        if (this.storageEngine) {
            console.log('💾 Saving database...');
            this.storageEngine.close();
        }
        
        if (this.rl) {
            this.rl.close();
        }
        
        process.exit(0);
    }
}

// Main execution
if (require.main === module) {
    const cli = new KronosSQL_CLI();
    cli.start();
}

module.exports = KronosSQL_CLI;