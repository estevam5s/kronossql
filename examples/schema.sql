-- KronosSQL Example Schema
-- Demonstrates various features of KronosSQL

-- Create users table with JSONB and TTL
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) NOT NULL,
    profile JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    last_login TIMESTAMP
) TTL_SECONDS = 86400,  -- 24 hours
  STORAGE_ENGINE = 'ROWSTORE',
  SHARD_KEY (id);

-- Create analytics table with columnstore for fast aggregation
CREATE TABLE page_views (
    id INTEGER PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    page_url VARCHAR(500),
    timestamp TIMESTAMP,
    metadata JSONB,
    session_id UUID
) STORAGE_ENGINE = 'COLUMNSTORE',
  PARTITION_BY HASH(user_id) PARTITIONS 8;

-- Create hybrid table for mixed workloads
CREATE TABLE products (
    id INTEGER PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10,2),
    category_id INTEGER,
    specs JSONB,
    created_at TIMESTAMP DEFAULT NOW()
) STORAGE_ENGINE = 'HYBRID'
  HOT_PARTITION = (name, price, category_id)
  COLD_PARTITION = (description, specs);

-- Create session table with short TTL
CREATE TABLE user_sessions (
    session_id UUID PRIMARY KEY,
    user_id INTEGER NOT NULL,
    data JSONB,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT NOW()
) TTL_SECONDS = 3600;  -- 1 hour

-- Create materialized view for real-time analytics
CREATE MATERIALIZED VIEW user_activity_summary AS
SELECT 
    u.id,
    u.username,
    COUNT(pv.id) as page_views,
    MAX(pv.timestamp) as last_activity,
    EXTRACT(DATE FROM pv.timestamp) as activity_date
FROM users u
LEFT JOIN page_views pv ON u.id = pv.user_id
WHERE pv.timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY u.id, u.username, EXTRACT(DATE FROM pv.timestamp)
REFRESH EVERY 5 MINUTES;

-- Create indexes for performance
CREATE INDEX idx_users_email ON users (email);
CREATE INDEX idx_users_created ON users (created_at);
CREATE INDEX idx_pageviews_timestamp ON page_views (timestamp);
CREATE INDEX idx_pageviews_user ON page_views (user_id, timestamp);

-- JSONB GIN index for fast JSON queries
CREATE INDEX idx_users_profile_gin ON users USING GIN (profile);
CREATE INDEX idx_pageviews_metadata_gin ON page_views USING GIN (metadata);

-- Spatial index example (if implementing spatial features)
-- CREATE SPATIAL INDEX idx_user_location ON users ((profile->>'location'));
