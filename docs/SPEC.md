# KronosSQL Database Language Specification

## Version 1.0.0

### 1. Overview and Objectives

KronosSQL is a modern, distributed SQL database language designed for high-performance, ACID-compliant transactions with built-in support for:
- Multi-Version Concurrency Control (MVCC)
- JSON/JSONB native support
- Time-to-Live (TTL) data expiration
- Horizontal sharding and partitioning
- Columnstore and rowstore hybrid storage
- Advanced analytics and window functions

**Target Audience:**
- Enterprise applications requiring ACID guarantees
- Real-time analytics workloads
- Distributed systems with eventual consistency needs
- IoT and time-series data management

### 2. Consistency Model and Transactions

#### 2.1 MVCC Implementation
- Snapshot Isolation by default
- Each transaction sees a consistent snapshot at start time
- No read locks required for SELECT operations
- Write conflicts detected at commit time

#### 2.2 Transaction Levels
```sql
-- Available isolation levels
SET TRANSACTION ISOLATION LEVEL READ_UNCOMMITTED;
SET TRANSACTION ISOLATION LEVEL READ_COMMITTED;
SET TRANSACTION ISOLATION LEVEL REPEATABLE_READ; -- Default
SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
SET TRANSACTION ISOLATION LEVEL LINEARIZABLE;    -- KronosSQL extension
```

#### 2.3 Write-Ahead Logging (WAL)
- All changes logged before data modification
- Crash recovery via WAL replay
- Configurable sync modes: FSYNC, ASYNC, BATCH
- Automatic checkpoint at configurable intervals

### 3. Storage Model

#### 3.1 Page Structure (16KB default)
```
Page Header (96 bytes):
- Magic number (8 bytes)
- Page ID (8 bytes) 
- LSN (Log Sequence Number) (8 bytes)
- Checksum (4 bytes)
- Page type (4 bytes)
- Free space offset (4 bytes)
- Slot count (4 bytes)
- Reserved (56 bytes)

Page Body (16KB - 96 bytes):
- Slot directory (grows down)
- Tuple data (grows up)
- Free space (middle)
```

#### 3.2 Data Layout Options
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email VARCHAR(255),
    data JSONB
) STORAGE_ENGINE = 'ROWSTORE';

CREATE TABLE analytics_data (
    timestamp TIMESTAMP,
    metric_value DECIMAL(10,2),
    tags JSONB
) STORAGE_ENGINE = 'COLUMNSTORE';

CREATE TABLE hybrid_table (
    hot_data VARCHAR(100),
    cold_data TEXT
) STORAGE_ENGINE = 'HYBRID' 
  HOT_PARTITION = (hot_data)
  COLD_PARTITION = (cold_data);
```

### 4. Native Data Types

#### 4.1 Numeric Types
- `TINYINT` (1 byte, -128 to 127)
- `SMALLINT` (2 bytes, -32,768 to 32,767)
- `INTEGER` (4 bytes, -2^31 to 2^31-1)
- `BIGINT` (8 bytes, -2^63 to 2^63-1)
- `DECIMAL(p,s)` (variable precision)
- `FLOAT` (4 bytes, IEEE 754)
- `DOUBLE` (8 bytes, IEEE 754)

#### 4.2 String Types
- `CHAR(n)` (fixed length)
- `VARCHAR(n)` (variable length)
- `TEXT` (unlimited length)
- `BINARY(n)` (fixed binary)
- `VARBINARY(n)` (variable binary)
- `BLOB` (unlimited binary)

#### 4.3 Temporal Types
- `DATE` (YYYY-MM-DD)
- `TIME` (HH:MM:SS.ffffff)
- `TIMESTAMP` (YYYY-MM-DD HH:MM:SS.ffffff)
- `DATETIME` (alias for TIMESTAMP)
- `INTERVAL` (duration)

#### 4.4 Advanced Types
- `JSON` (text-based JSON)
- `JSONB` (binary JSON with indexing)
- `UUID` (128-bit unique identifier)
- `GEOMETRY` (spatial data)
- `POINT` (2D coordinates)
- `POLYGON` (geometric shapes)

### 5. Indexing System

#### 5.1 B+ Tree Indexes (Default)
```sql
CREATE INDEX idx_user_email ON users (email);
CREATE UNIQUE INDEX idx_user_id ON users (id);
```

#### 5.2 JSONB Indexes (GIN-like)
```sql
CREATE INDEX idx_user_data_gin ON users USING GIN (data);
CREATE INDEX idx_user_data_path ON users ((data->>'$.email'));
```

#### 5.3 Columnstore Indexes
```sql
CREATE COLUMNSTORE INDEX idx_analytics_cs ON analytics_data (timestamp, metric_value);
```

#### 5.4 Spatial Indexes
```sql
CREATE SPATIAL INDEX idx_location ON locations (geom);
```

### 6. KronosSQL Extensions

#### 6.1 Sharding and Partitioning
```sql
CREATE TABLE distributed_users (
    id INTEGER PRIMARY KEY,
    region VARCHAR(50),
    email VARCHAR(255)
) 
PARTITION_BY HASH(id) PARTITIONS 16
SHARD_KEY (region)
DISTRIBUTE_BY (region);
```

#### 6.2 Time-to-Live (TTL)
```sql
CREATE TABLE session_data (
    session_id UUID PRIMARY KEY,
    data JSONB,
    created_at TIMESTAMP DEFAULT NOW()
) TTL_SECONDS = 3600;  -- Expire after 1 hour
```

#### 6.3 Materialized Views
```sql
CREATE MATERIALIZED VIEW user_stats AS
SELECT region, COUNT(*) as user_count
FROM distributed_users
GROUP BY region
REFRESH EVERY 5 MINUTES;
```

#### 6.4 Encryption
```sql
CREATE TABLE sensitive_data (
    id INTEGER PRIMARY KEY,
    secret_data TEXT ENCRYPTED,
    public_data TEXT
) ENCRYPTION_KEY = 'user_key_001';
```

### 7. Administrative Commands

#### 7.1 Database Maintenance
```sql
VACUUM FULL database_name;
ANALYZE TABLE table_name;
OPTIMIZE TABLE table_name;
REINDEX table_name;
CHECKPOINT;
```

#### 7.2 Backup and Restore
```sql
BACKUP DATABASE my_db TO '/path/backup.kdb';
RESTORE DATABASE my_db FROM '/path/backup.kdb';
```

#### 7.3 Query Analysis
```sql
EXPLAIN PLAN FOR SELECT * FROM users WHERE email = 'test@example.com';
EXPLAIN ANALYZE SELECT * FROM large_table ORDER BY created_at;
```

### 8. Security Model

#### 8.1 Authentication
- Built-in user/password authentication
- External authentication providers (LDAP, OAuth2)
- Certificate-based authentication
- Multi-factor authentication support

#### 8.2 Authorization
```sql
CREATE ROLE analyst;
CREATE ROLE admin;

GRANT SELECT ON analytics_data TO analyst;
GRANT ALL PRIVILEGES ON *.* TO admin;

CREATE USER 'john'@'localhost' IDENTIFIED BY 'secure_password';
GRANT analyst TO 'john'@'localhost';
```

#### 8.3 Row-Level Security
```sql
CREATE POLICY user_isolation ON users
FOR ALL TO user_role
USING (user_id = CURRENT_USER_ID());

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
```

### 9. Network Protocol

#### 9.1 Connection Management
- TCP/IP with optional TLS encryption
- Connection pooling support
- Prepared statement protocol
- Binary result format for performance

#### 9.2 Client Libraries
- Native Node.js driver
- JDBC-compatible driver
- Python asyncio driver
- Go database/sql driver

### 10. Limitations and Future Work

#### 10.1 Current PoC Limitations
- Single-node only (clustering in roadmap)
- Limited index types (B+ tree only in PoC)
- Basic security implementation
- No replication support

#### 10.2 Planned Features
- Multi-master replication
- Cross-datacenter clusters
- Advanced compression algorithms
- Stream processing integration
- Machine learning SQL extensions

---

**Document Version:** 1.0.0
**Last Updated:** 2025-09-03T17:22:24.168Z
**Authors:** KronosSQL Development Team
