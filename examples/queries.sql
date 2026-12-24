-- KronosSQL Example Queries
-- Demonstrates the power of KronosSQL syntax and features

-- Basic CRUD Operations
-- ====================

-- Insert users with JSONB data
INSERT INTO users (id, username, email, profile) VALUES 
(1, 'alice', 'alice@example.com', '{"age": 28, "department": "engineering", "location": {"city": "NYC", "country": "USA"}}'),
(2, 'bob', 'bob@example.com', '{"age": 32, "department": "marketing", "skills": ["sql", "analytics"]}'),
(3, 'charlie', 'charlie@example.com', '{"age": 25, "department": "engineering", "location": {"city": "SF", "country": "USA"}}');

-- Insert page view analytics data
INSERT INTO page_views (id, user_id, page_url, timestamp, metadata, session_id) VALUES
(1, 1, '/dashboard', NOW(), '{"browser": "Chrome", "device": "desktop"}', UUID()),
(2, 1, '/profile', NOW() - INTERVAL '5 minutes', '{"browser": "Chrome", "device": "desktop"}', UUID()),
(3, 2, '/reports', NOW() - INTERVAL '10 minutes', '{"browser": "Firefox", "device": "mobile"}', UUID()),
(4, 3, '/dashboard', NOW() - INTERVAL '15 minutes', '{"browser": "Safari", "device": "desktop"}', UUID());

-- Advanced JSON Queries
-- =====================

-- Extract JSON fields using -> and ->> operators
SELECT 
    username,
    profile->>'age' as age,
    profile->>'department' as department,
    profile->'location'->>'city' as city
FROM users
WHERE profile->>'department' = 'engineering';

-- Query users by nested JSON properties
SELECT username, profile->>'age' as age
FROM users 
WHERE CAST(profile->>'age' AS INTEGER) > 30;

-- Find users in specific locations
SELECT username, profile->'location'->>'city' as city
FROM users
WHERE profile->'location'->>'country' = 'USA';

-- Check if JSON contains specific keys
SELECT username, profile
FROM users
WHERE JSON_CONTAINS(profile, '{"department": "engineering"}');

-- Analytics and Aggregation Queries
-- =================================

-- Page views per user
SELECT 
    u.username,
    COUNT(pv.id) as total_views,
    COUNT(DISTINCT pv.session_id) as unique_sessions
FROM users u
LEFT JOIN page_views pv ON u.id = pv.user_id
GROUP BY u.id, u.username
ORDER BY total_views DESC;

-- Popular pages analysis
SELECT 
    page_url,
    COUNT(*) as view_count,
    COUNT(DISTINCT user_id) as unique_users,
    AVG(CAST(metadata->>'load_time' AS FLOAT)) as avg_load_time
FROM page_views
GROUP BY page_url
ORDER BY view_count DESC;

-- Time-based analytics with window functions
SELECT 
    user_id,
    page_url,
    timestamp,
    LAG(timestamp) OVER (PARTITION BY user_id ORDER BY timestamp) as prev_timestamp,
    timestamp - LAG(timestamp) OVER (PARTITION BY user_id ORDER BY timestamp) as time_diff
FROM page_views
ORDER BY user_id, timestamp;

-- Device and browser analytics from JSON metadata
SELECT 
    metadata->>'browser' as browser,
    metadata->>'device' as device_type,
    COUNT(*) as usage_count
FROM page_views
WHERE metadata IS NOT NULL
GROUP BY metadata->>'browser', metadata->>'device'
ORDER BY usage_count DESC;

-- Advanced Filtering and Search
-- =============================

-- Full-text search simulation with LIKE
SELECT username, profile
FROM users 
WHERE username LIKE '%ali%' 
   OR profile->>'department' LIKE '%eng%';

-- Complex WHERE clauses with JSON
SELECT *
FROM users
WHERE profile->>'age' BETWEEN '25' AND '30'
  AND profile->'location'->>'country' = 'USA'
  AND JSON_CONTAINS(profile, '{"department": "engineering"}');

-- CASE expressions with JSON data
SELECT 
    username,
    profile->>'age' as age,
    CASE 
        WHEN CAST(profile->>'age' AS INTEGER) < 25 THEN 'Junior'
        WHEN CAST(profile->>'age' AS INTEGER) BETWEEN 25 AND 30 THEN 'Mid-level'
        ELSE 'Senior'
    END as experience_level
FROM users;

-- Subqueries and Joins
-- ====================

-- Find users who have viewed more than 2 pages
SELECT u.username, u.email
FROM users u
WHERE u.id IN (
    SELECT user_id 
    FROM page_views 
    GROUP BY user_id 
    HAVING COUNT(*) > 2
);

-- Users with their latest page view
SELECT 
    u.username,
    u.profile->>'department' as department,
    latest_pv.page_url as last_page,
    latest_pv.timestamp as last_visit
FROM users u
LEFT JOIN (
    SELECT 
        user_id,
        page_url,
        timestamp,
        ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY timestamp DESC) as rn
    FROM page_views
) latest_pv ON u.id = latest_pv.user_id AND latest_pv.rn = 1;

-- Data Modification with JSON
-- ===========================

-- Update JSON fields
UPDATE users 
SET profile = JSON_SET(profile, '$.last_updated', NOW())
WHERE id = 1;

-- Add new JSON properties
UPDATE users
SET profile = JSON_SET(profile, '$.status', 'active')
WHERE profile->>'department' = 'engineering';

-- KronosSQL-Specific Features
-- ===========================

-- Query with EXPLAIN to see execution plan
-- EXPLAIN SELECT * FROM users WHERE profile->>'age' > '25';

-- Use TTL feature - these records will auto-expire
INSERT INTO user_sessions (session_id, user_id, data) VALUES
(UUID(), 1, '{"login_time": "' || NOW() || '", "ip": "192.168.1.1"}');

-- Demonstrate UPSERT functionality
INSERT INTO users (id, username, email, profile)
VALUES (1, 'alice_updated', 'alice.new@example.com', '{"age": 29, "updated": true}')
ON CONFLICT (id) 
DO UPDATE SET 
    email = EXCLUDED.email,
    profile = EXCLUDED.profile;

-- Complex Analytics Query
-- =======================

-- User engagement analysis with multiple CTEs
WITH user_stats AS (
    SELECT 
        u.id,
        u.username,
        u.profile->>'department' as department,
        COUNT(pv.id) as page_views,
        COUNT(DISTINCT DATE(pv.timestamp)) as active_days,
        MIN(pv.timestamp) as first_visit,
        MAX(pv.timestamp) as last_visit
    FROM users u
    LEFT JOIN page_views pv ON u.id = pv.user_id
    GROUP BY u.id, u.username, u.profile->>'department'
),
engagement_scores AS (
    SELECT *,
        CASE 
            WHEN page_views > 10 THEN 'High'
            WHEN page_views > 5 THEN 'Medium'
            ELSE 'Low'
        END as engagement_level
    FROM user_stats
)
SELECT 
    department,
    engagement_level,
    COUNT(*) as user_count,
    AVG(page_views) as avg_page_views,
    AVG(active_days) as avg_active_days
FROM engagement_scores
GROUP BY department, engagement_level
ORDER BY department, engagement_level;
