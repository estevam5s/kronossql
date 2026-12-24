-- =============================================================================
-- KRONOSSQL WORKING EXAMPLES - TESTED AND FUNCTIONAL
-- Based on current implementation capabilities
-- =============================================================================

-- BASIC DDL OPERATIONS (WORKING)
-- =============================================================================

-- 1. Simple table creation with basic data types
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    name VARCHAR(50),
    email VARCHAR(100)
);

-- 2. Table with various data types and constraints
CREATE TABLE products (
    id INTEGER PRIMARY KEY,
    sku VARCHAR(20) UNIQUE,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500),
    price INTEGER,
    stock INTEGER DEFAULT 0
);

-- 3. Table with KronosSQL specific features
CREATE TABLE sessions (
    session_id VARCHAR(64) PRIMARY KEY,
    user_id INTEGER,
    data VARCHAR(1000),
    created_at INTEGER
) TTL_SECONDS = 3600;

-- 4. Table with sharding key
CREATE TABLE orders (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    total INTEGER,
    status VARCHAR(20)
) SHARD_KEY (user_id);

-- 5. Table with partitioning
CREATE TABLE logs (
    id INTEGER PRIMARY KEY,
    level VARCHAR(10),
    message VARCHAR(500),
    timestamp INTEGER
) PARTITION_BY HASH(id);

-- META COMMANDS (WORKING)
-- =============================================================================

-- List all tables
-- .tables

-- Show table schema
-- .schema USERS
-- .schema PRODUCTS

-- Show database statistics
-- .stats

-- Force checkpoint
-- .checkpoint

-- Help command
-- .help

-- Exit
-- .exit

-- =============================================================================
-- EXAMPLES OF USAGE IN CLI
-- =============================================================================

/*
To test these examples in the CLI:

1. Start KronosSQL CLI:
   node cli/kronos-cli.js

2. Create tables:
   CREATE TABLE users (id INTEGER PRIMARY KEY, name VARCHAR(50), email VARCHAR(100));
   CREATE TABLE products (id INTEGER PRIMARY KEY, name VARCHAR(100), price INTEGER);

3. Check tables:
   .tables
   .schema USERS
   .schema PRODUCTS

4. Check statistics:
   .stats

5. Exit:
   .exit

NOTES:
- Table names are automatically converted to UPPERCASE
- Use UPPERCASE when referencing tables in .schema command
- PRIMARY KEY constraint is supported
- VARCHAR, INTEGER data types are supported
- NOT NULL, UNIQUE, DEFAULT constraints are supported
- TTL_SECONDS table option is supported
- SHARD_KEY table option is supported
- PARTITION_BY HASH table option is supported
*/

-- =============================================================================
-- KRONOSSQL SPECIFIC FEATURES THAT ARE IMPLEMENTED
-- =============================================================================

-- 1. TTL (Time To Live) Tables
CREATE TABLE temp_data (
    id INTEGER PRIMARY KEY,
    data VARCHAR(200),
    expires_at INTEGER
) TTL_SECONDS = 1800; -- 30 minutes

-- 2. Sharded Tables
CREATE TABLE user_data (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    profile_data VARCHAR(1000)
) SHARD_KEY (user_id);

-- 3. Partitioned Tables
CREATE TABLE analytics (
    id INTEGER PRIMARY KEY,
    metric_name VARCHAR(50),
    value INTEGER,
    timestamp INTEGER
) PARTITION_BY HASH(timestamp);

-- 4. Combined Features
CREATE TABLE distributed_logs (
    id INTEGER PRIMARY KEY,
    source VARCHAR(50),
    level VARCHAR(10),
    message VARCHAR(500),
    timestamp INTEGER
) SHARD_KEY (source) PARTITION_BY HASH(timestamp) TTL_SECONDS = 86400;

-- =============================================================================
-- COLUMN CONSTRAINTS SUPPORTED
-- =============================================================================

CREATE TABLE constraint_examples (
    id INTEGER PRIMARY KEY,           -- Primary key constraint
    username VARCHAR(50) UNIQUE,      -- Unique constraint
    email VARCHAR(100) NOT NULL,      -- Not null constraint
    status VARCHAR(20) DEFAULT 'active',  -- Default value constraint
    age INTEGER,
    score INTEGER
);

-- =============================================================================
-- DATA TYPES SUPPORTED
-- =============================================================================

CREATE TABLE data_types_demo (
    -- Integer types
    id INTEGER PRIMARY KEY,
    small_num INTEGER,
    big_num INTEGER,
    
    -- String types
    short_text VARCHAR(50),
    medium_text VARCHAR(255),
    long_text VARCHAR(1000),
    
    -- Note: Other types like DECIMAL, DATE, TIMESTAMP, BOOLEAN, JSON 
    -- may be parsed but functionality depends on execution engine
    price INTEGER,              -- Use INTEGER for cents to avoid decimals
    created_timestamp INTEGER,  -- Use INTEGER for Unix timestamps
    is_active INTEGER          -- Use INTEGER for boolean (0/1)
);

-- =============================================================================
-- WHAT'S CURRENTLY WORKING VS NOT WORKING
-- =============================================================================

/*
WORKING:
✓ CREATE TABLE with basic syntax
✓ Column definitions with data types (INTEGER, VARCHAR)
✓ Primary key constraints
✓ UNIQUE constraints  
✓ NOT NULL constraints
✓ DEFAULT value constraints
✓ TTL_SECONDS table option
✓ SHARD_KEY table option  
✓ PARTITION_BY HASH table option
✓ Meta commands (.tables, .schema, .stats, .help, .exit)
✓ Table listing and schema display

NOT WORKING YET (based on parser errors seen):
✗ INSERT statements (parse errors)
✗ SELECT statements (table reference issues)
✗ UPDATE statements
✗ DELETE statements
✗ Complex expressions in constraints
✗ Foreign key constraints
✗ Multiple column primary keys
✗ Advanced data types (DATE, TIMESTAMP, DECIMAL, BOOLEAN, JSON)
✗ JOIN operations
✗ Subqueries
✗ Window functions
✗ Transactions (BEGIN, COMMIT, ROLLBACK)
✗ CREATE INDEX
✗ CREATE VIEW
✗ ALTER TABLE
✗ DROP TABLE

PARSER IS IMPLEMENTED BUT NEEDS TESTING:
? Column constraint parsing (CHECK, FOREIGN KEY)
? Table options parsing (STORAGE_ENGINE)
? Expression parsing for WHERE clauses
? Function calls in expressions
*/

-- =============================================================================
-- RECOMMENDED TEST SEQUENCE
-- =============================================================================

/*
1. Start with simple table creation:
   CREATE TABLE test1 (id INTEGER PRIMARY KEY, name VARCHAR(50));

2. Test meta commands:
   .tables
   .schema TEST1
   .stats

3. Try different constraints:
   CREATE TABLE test2 (id INTEGER PRIMARY KEY, email VARCHAR(100) UNIQUE NOT NULL);

4. Test KronosSQL features:
   CREATE TABLE test3 (id INTEGER PRIMARY KEY, data VARCHAR(100)) TTL_SECONDS = 3600;

5. Test sharding:
   CREATE TABLE test4 (id INTEGER, user_id INTEGER) SHARD_KEY (user_id);

6. Test partitioning:
   CREATE TABLE test5 (id INTEGER PRIMARY KEY, timestamp INTEGER) PARTITION_BY HASH(timestamp);
*/