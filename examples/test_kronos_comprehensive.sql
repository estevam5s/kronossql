-- =============================================================================
-- KRONOSSQL COMPREHENSIVE TEST SUITE
-- Testing all language features and keywords
-- =============================================================================

-- BASIC DDL OPERATIONS
-- =============================================================================

-- CREATE TABLE with various data types
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash CHAR(64) NOT NULL,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    age SMALLINT CHECK (age >= 0 AND age <= 150),
    salary DECIMAL(10,2) DEFAULT 0.00,
    birth_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    profile_data JSON,
    avatar BLOB,
    bio TEXT
);

-- CREATE TABLE with foreign key constraints
CREATE TABLE posts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    title VARCHAR(200) NOT NULL,
    content TEXT,
    view_count INTEGER DEFAULT 0,
    rating FLOAT DEFAULT 0.0,
    published_at DATETIME,
    metadata JSONB,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- CREATE TABLE with composite primary key
CREATE TABLE user_roles (
    user_id INTEGER,
    role_name VARCHAR(50),
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    assigned_by INTEGER,
    PRIMARY KEY (user_id, role_name),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (assigned_by) REFERENCES users(id)
);

-- CREATE TABLE with advanced column constraints
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT GENERATE_UUID(),
    sku VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price NUMERIC(10,2) CHECK (price > 0),
    stock_quantity INTEGER DEFAULT 0 CHECK (stock_quantity >= 0),
    category_id INTEGER,
    weight REAL,
    dimensions GEOMETRY,
    location POINT,
    created_at TIMESTAMP GENERATED ALWAYS AS (CURRENT_TIMESTAMP),
    updated_at TIMESTAMP,
    ttl_seconds INTEGER TTL_SECONDS 86400
) SHARD_KEY (category_id) PARTITION_BY HASH(category_id);

-- CREATE INDEX examples
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_name ON users(first_name, last_name);
CREATE UNIQUE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_posts_published ON posts(published_at DESC) WHERE published_at IS NOT NULL;

-- CREATE VIEW examples
CREATE VIEW active_users AS 
SELECT id, username, email, first_name, last_name, created_at
FROM users 
WHERE is_active = TRUE;

CREATE VIEW user_post_summary AS
SELECT 
    u.id,
    u.username,
    COUNT(p.id) AS post_count,
    AVG(p.rating) AS avg_rating,
    MAX(p.published_at) AS last_post_date
FROM users u
LEFT JOIN posts p ON u.id = p.user_id
GROUP BY u.id, u.username;

-- CREATE SEQUENCE
CREATE SEQUENCE order_number_seq 
START WITH 1000 
INCREMENT BY 1 
MINVALUE 1000 
MAXVALUE 999999;

-- CREATE FUNCTION examples
CREATE FUNCTION calculate_age(birth_date DATE) 
RETURNS INTEGER
AS $$
BEGIN
    RETURN EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM birth_date);
END;
$$;

CREATE FUNCTION get_user_full_name(user_id INTEGER)
RETURNS VARCHAR(101)
AS $$
DECLARE
    full_name VARCHAR(101);
BEGIN
    SELECT CONCAT(first_name, ' ', last_name) INTO full_name
    FROM users 
    WHERE id = user_id;
    RETURN full_name;
END;
$$;

-- CREATE PROCEDURE
CREATE PROCEDURE update_user_status(IN p_user_id INTEGER, IN p_status BOOLEAN)
AS $$
BEGIN
    UPDATE users 
    SET is_active = p_status, 
        updated_at = CURRENT_TIMESTAMP 
    WHERE id = p_user_id;
    
    IF ROW_COUNT() = 0 THEN
        THROW 'User not found';
    END IF;
END;
$$;

-- CREATE TRIGGER
CREATE TRIGGER trg_users_update_timestamp
    BEFORE UPDATE ON users
    FOR EACH ROW
BEGIN
    SET NEW.updated_at = CURRENT_TIMESTAMP;
END;

-- DML OPERATIONS
-- =============================================================================

-- INSERT examples
INSERT INTO users (username, email, password_hash, first_name, last_name, age, birth_date)
VALUES 
    ('john_doe', 'john@example.com', 'hash123', 'John', 'Doe', 30, '1994-01-15'),
    ('jane_smith', 'jane@example.com', 'hash456', 'Jane', 'Smith', 28, '1996-03-22'),
    ('bob_wilson', 'bob@example.com', 'hash789', 'Bob', 'Wilson', 35, '1989-07-10');

-- INSERT with subquery
INSERT INTO posts (user_id, title, content, published_at)
SELECT id, 'Welcome Post', 'This is my first post!', CURRENT_TIMESTAMP
FROM users 
WHERE username = 'john_doe';

-- INSERT with JSON data
INSERT INTO users (username, email, password_hash, first_name, last_name, profile_data)
VALUES ('alice_brown', 'alice@example.com', 'hashABC', 'Alice', 'Brown', 
        '{"preferences": {"theme": "dark", "notifications": true}, "badges": ["newcomer"]}');

-- BULK INSERT
INSERT INTO products (sku, name, description, price, stock_quantity, category_id)
VALUES 
    ('SKU001', 'Laptop Computer', 'High-performance laptop', 999.99, 50, 1),
    ('SKU002', 'Wireless Mouse', 'Ergonomic wireless mouse', 29.99, 200, 2),
    ('SKU003', 'USB Keyboard', 'Mechanical keyboard', 79.99, 100, 2),
    ('SKU004', 'Monitor 27"', '4K Ultra HD monitor', 299.99, 25, 1);

-- UPDATE examples
UPDATE users 
SET salary = 75000.00, is_active = TRUE 
WHERE username = 'john_doe';

-- UPDATE with JOIN
UPDATE users u
SET salary = salary * 1.1
FROM user_roles ur
WHERE u.id = ur.user_id 
AND ur.role_name = 'manager';

-- UPDATE with CASE
UPDATE products 
SET price = CASE 
    WHEN stock_quantity > 100 THEN price * 0.9  -- 10% discount
    WHEN stock_quantity < 10 THEN price * 1.1   -- 10% markup
    ELSE price
END;

-- DELETE examples
DELETE FROM posts 
WHERE view_count = 0 AND published_at < DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY);

DELETE FROM users 
WHERE is_active = FALSE 
AND created_at < DATE_SUB(CURRENT_DATE, INTERVAL 365 DAY);

-- QUERY OPERATIONS
-- =============================================================================

-- Basic SELECT
SELECT * FROM users;

SELECT username, email, first_name, last_name 
FROM users 
WHERE is_active = TRUE;

-- SELECT with WHERE conditions
SELECT * FROM users 
WHERE age BETWEEN 25 AND 35 
AND first_name LIKE 'J%';

SELECT * FROM products 
WHERE price IN (29.99, 79.99, 299.99);

SELECT * FROM users 
WHERE email IS NOT NULL 
AND profile_data IS NOT NULL;

-- SELECT with ORDER BY and LIMIT
SELECT username, email, created_at 
FROM users 
ORDER BY created_at DESC 
LIMIT 10 OFFSET 5;

-- SELECT DISTINCT
SELECT DISTINCT category_id FROM products;

SELECT DISTINCT first_name, last_name FROM users;

-- JOINS
-- =============================================================================

-- INNER JOIN
SELECT u.username, p.title, p.published_at
FROM users u
INNER JOIN posts p ON u.id = p.user_id
WHERE u.is_active = TRUE;

-- LEFT JOIN
SELECT u.username, COUNT(p.id) as post_count
FROM users u
LEFT JOIN posts p ON u.id = p.user_id
GROUP BY u.id, u.username;

-- RIGHT JOIN  
SELECT p.title, u.username
FROM posts p
RIGHT JOIN users u ON p.user_id = u.id;

-- FULL OUTER JOIN
SELECT u.username, p.title
FROM users u
FULL OUTER JOIN posts p ON u.id = p.user_id;

-- Self JOIN
SELECT u1.username as user1, u2.username as user2
FROM users u1
JOIN users u2 ON u1.id < u2.id
WHERE u1.first_name = u2.first_name;

-- Multiple JOINs
SELECT u.username, p.title, ur.role_name
FROM users u
JOIN posts p ON u.id = p.user_id
JOIN user_roles ur ON u.id = ur.user_id;

-- AGGREGATION AND GROUP BY
-- =============================================================================

-- Basic aggregations
SELECT COUNT(*) as total_users FROM users;
SELECT AVG(age) as average_age FROM users WHERE age IS NOT NULL;
SELECT MIN(price), MAX(price), AVG(price) FROM products;
SELECT SUM(stock_quantity) as total_stock FROM products;

-- GROUP BY with HAVING
SELECT category_id, COUNT(*) as product_count, AVG(price) as avg_price
FROM products
GROUP BY category_id
HAVING COUNT(*) > 2 AND AVG(price) > 100;

SELECT EXTRACT(YEAR FROM created_at) as year, COUNT(*) as user_count
FROM users
GROUP BY EXTRACT(YEAR FROM created_at)
ORDER BY year;

-- SUBQUERIES
-- =============================================================================

-- Subquery in WHERE
SELECT * FROM users 
WHERE id IN (
    SELECT DISTINCT user_id FROM posts 
    WHERE published_at > DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY)
);

-- Correlated subquery
SELECT u.username, u.email
FROM users u
WHERE EXISTS (
    SELECT 1 FROM posts p 
    WHERE p.user_id = u.id AND p.rating > 4.0
);

-- Subquery with ALL/ANY/SOME
SELECT * FROM products 
WHERE price > ALL (
    SELECT AVG(price) FROM products GROUP BY category_id
);

SELECT * FROM users 
WHERE age > ANY (
    SELECT age FROM users WHERE first_name = 'John'
);

-- SET OPERATIONS
-- =============================================================================

-- UNION
SELECT username as name FROM users WHERE first_name LIKE 'J%'
UNION
SELECT name FROM products WHERE name LIKE 'J%';

-- UNION ALL
SELECT 'user' as type, username as name FROM users
UNION ALL
SELECT 'product' as type, name FROM products;

-- INTERSECT
SELECT username FROM users WHERE age > 30
INTERSECT
SELECT username FROM users WHERE is_active = TRUE;

-- EXCEPT (MINUS)
SELECT username FROM users
EXCEPT
SELECT u.username FROM users u
JOIN posts p ON u.id = p.user_id;

-- WINDOW FUNCTIONS
-- =============================================================================

-- ROW_NUMBER, RANK, DENSE_RANK
SELECT 
    username,
    salary,
    ROW_NUMBER() OVER (ORDER BY salary DESC) as row_num,
    RANK() OVER (ORDER BY salary DESC) as rank_val,
    DENSE_RANK() OVER (ORDER BY salary DESC) as dense_rank_val
FROM users 
WHERE salary IS NOT NULL;

-- PARTITION BY
SELECT 
    category_id,
    name,
    price,
    ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY price DESC) as price_rank,
    AVG(price) OVER (PARTITION BY category_id) as category_avg_price
FROM products;

-- LAG and LEAD
SELECT 
    username,
    created_at,
    LAG(created_at) OVER (ORDER BY created_at) as prev_user_date,
    LEAD(created_at) OVER (ORDER BY created_at) as next_user_date
FROM users;

-- FIRST_VALUE and LAST_VALUE
SELECT 
    username,
    salary,
    FIRST_VALUE(salary) OVER (ORDER BY created_at ROWS UNBOUNDED PRECEDING) as first_salary,
    LAST_VALUE(salary) OVER (ORDER BY created_at ROWS BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING) as last_salary
FROM users 
WHERE salary IS NOT NULL;

-- Aggregate window functions
SELECT 
    username,
    age,
    COUNT(*) OVER () as total_users,
    AVG(age) OVER () as avg_age,
    STDDEV(age) OVER () as age_stddev
FROM users 
WHERE age IS NOT NULL;

-- PERCENTILE functions
SELECT 
    username,
    salary,
    PERCENTILE_CONT(0.5) OVER () as median_salary,
    PERCENTILE_DISC(0.25) OVER () as q1_salary,
    PERCENT_RANK() OVER (ORDER BY salary) as salary_percentile
FROM users 
WHERE salary IS NOT NULL;

-- CONDITIONAL EXPRESSIONS
-- =============================================================================

-- CASE expressions
SELECT 
    username,
    age,
    CASE 
        WHEN age < 25 THEN 'Young'
        WHEN age BETWEEN 25 AND 40 THEN 'Adult'
        WHEN age > 40 THEN 'Senior'
        ELSE 'Unknown'
    END as age_group
FROM users;

-- CASE with aggregation
SELECT 
    category_id,
    COUNT(*) as total_products,
    COUNT(CASE WHEN price > 100 THEN 1 END) as expensive_products,
    COUNT(CASE WHEN stock_quantity > 50 THEN 1 END) as high_stock_products
FROM products
GROUP BY category_id;

-- COALESCE and NULLIF
SELECT 
    username,
    COALESCE(first_name, 'Unknown') as display_name,
    NULLIF(age, 0) as valid_age
FROM users;

-- TRANSACTION CONTROL
-- =============================================================================

-- Basic transaction
BEGIN TRANSACTION;
    INSERT INTO users (username, email, password_hash, first_name, last_name) 
    VALUES ('test_user', 'test@example.com', 'testhash', 'Test', 'User');
    
    UPDATE products SET stock_quantity = stock_quantity - 1 WHERE sku = 'SKU001';
COMMIT;

-- Transaction with savepoint
BEGIN;
    INSERT INTO products (sku, name, price, stock_quantity, category_id) 
    VALUES ('SKU999', 'Test Product', 99.99, 10, 1);
    
    SAVEPOINT sp1;
    
    UPDATE products SET price = 199.99 WHERE sku = 'SKU999';
    
    -- Simulate error condition
    IF (SELECT COUNT(*) FROM products WHERE price > 150) > 5 THEN
        ROLLBACK TO SAVEPOINT sp1;
    END IF;
    
COMMIT;

-- Transaction isolation levels
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
BEGIN;
    SELECT * FROM users WHERE id = 1;
    -- Some operations
COMMIT;

SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
BEGIN;
    SELECT COUNT(*) FROM products;
    INSERT INTO products (sku, name, price, stock_quantity, category_id) 
    VALUES ('SKU1000', 'Serializable Test', 1.00, 1, 1);
COMMIT;

-- ADVANCED FEATURES
-- =============================================================================

-- Common Table Expressions (CTE)
WITH RECURSIVE user_hierarchy AS (
    SELECT id, username, 1 as level
    FROM users 
    WHERE id = 1
    
    UNION ALL
    
    SELECT u.id, u.username, uh.level + 1
    FROM users u
    JOIN user_hierarchy uh ON u.id = uh.id + 1
    WHERE uh.level < 5
)
SELECT * FROM user_hierarchy;

-- Recursive CTE for tree structures
WITH RECURSIVE category_tree AS (
    SELECT category_id, name, 0 as level
    FROM categories 
    WHERE parent_id IS NULL
    
    UNION ALL
    
    SELECT c.category_id, c.name, ct.level + 1
    FROM categories c
    JOIN category_tree ct ON c.parent_id = ct.category_id
)
SELECT * FROM category_tree;

-- EXPLAIN query plans
EXPLAIN SELECT u.username, COUNT(p.id)
FROM users u
LEFT JOIN posts p ON u.id = p.user_id
GROUP BY u.id, u.username
ORDER BY COUNT(p.id) DESC;

EXPLAIN ANALYZE SELECT * FROM products WHERE price BETWEEN 50 AND 200;

-- KRONOSSQL SPECIFIC FEATURES
-- =============================================================================

-- Distributed operations
SELECT * FROM products 
DISTRIBUTE_BY HASH(category_id) 
REPLICATE_TO 3;

-- Column store operations
SELECT category_id, AVG(price), COUNT(*)
FROM products 
USING COLUMNSTORE
GROUP BY category_id;

-- Memory operations
CREATE TABLE temp_calculations (
    id INTEGER,
    result DECIMAL(15,4)
) STORAGE_ENGINE MEMORY_ONLY;

-- Hot/Cold partitioning
ALTER TABLE posts 
PARTITION_BY RANGE(published_at) (
    PARTITION hot_data VALUES LESS THAN (DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY)) HOT_PARTITION,
    PARTITION warm_data VALUES LESS THAN (DATE_SUB(CURRENT_DATE, INTERVAL 90 DAY)),
    PARTITION cold_data VALUES LESS THAN (DATE_SUB(CURRENT_DATE, INTERVAL 365 DAY)) COLD_PARTITION
);

-- Compression
ALTER TABLE posts 
SET COMPRESSION = 'LZ4';

-- Encryption
ALTER TABLE users 
ENCRYPT COLUMN password_hash WITH KEY 'user_data_key';

-- TTL (Time To Live)
CREATE TABLE user_sessions (
    session_id VARCHAR(64) PRIMARY KEY,
    user_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    data JSON
) TTL_SECONDS 3600; -- 1 hour TTL

-- Monitoring and analysis
ANALYZE TABLE users;
ANALYZE TABLE products;

-- Vacuum and maintenance
VACUUM users;
OPTIMIZE TABLE products;
REINDEX users;

-- Backup operations
BACKUP DATABASE TO '/backup/kronos_backup_20241201.kdb';

-- Cluster operations
CLUSTER products ON idx_products_category;

-- Statistics
UPDATE STATISTICS users;
SHOW STATISTICS FOR TABLE products;

-- Security and permissions
GRANT SELECT, INSERT ON users TO ROLE 'app_user';
GRANT ALL PRIVILEGES ON posts TO USER 'admin_user';
REVOKE DELETE ON products FROM ROLE 'app_user';

-- Schema operations
CREATE SCHEMA analytics;
ALTER TABLE user_post_summary SET SCHEMA analytics;

-- DROP operations (cleanup)
-- =============================================================================

-- Drop constraints
ALTER TABLE posts DROP FOREIGN KEY posts_user_id_fk;

-- Drop indexes
DROP INDEX idx_users_name;
DROP INDEX idx_posts_published;

-- Drop views
DROP VIEW IF EXISTS user_post_summary;
DROP VIEW IF EXISTS active_users;

-- Drop functions and procedures
DROP FUNCTION IF EXISTS calculate_age;
DROP FUNCTION IF EXISTS get_user_full_name;
DROP PROCEDURE IF EXISTS update_user_status;

-- Drop triggers
DROP TRIGGER IF EXISTS trg_users_update_timestamp;

-- Drop tables (in correct order due to foreign keys)
DROP TABLE IF EXISTS user_roles;
DROP TABLE IF EXISTS posts;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS temp_calculations;
DROP TABLE IF EXISTS user_sessions;

-- Drop sequence
DROP SEQUENCE IF EXISTS order_number_seq;

-- Drop schema
DROP SCHEMA IF EXISTS analytics;

-- =============================================================================
-- END OF COMPREHENSIVE TEST SUITE
-- =============================================================================