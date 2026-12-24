-- Basic DDL Test
CREATE TABLE test_users (
    id INTEGER PRIMARY KEY,
    name VARCHAR(50),
    email VARCHAR(100)
);

-- Basic INSERT
INSERT INTO test_users (id, name, email) VALUES (1, 'João', 'joao@test.com');
INSERT INTO test_users (id, name, email) VALUES (2, 'Maria', 'maria@test.com');

-- Basic SELECT
SELECT * FROM test_users;

-- SELECT with WHERE
SELECT * FROM test_users WHERE id = 1;

-- UPDATE
UPDATE test_users SET name = 'João Silva' WHERE id = 1;

-- SELECT after update
SELECT * FROM test_users;

-- DELETE
DELETE FROM test_users WHERE id = 2;

-- Final SELECT
SELECT * FROM test_users;

-- DROP TABLE
DROP TABLE test_users;