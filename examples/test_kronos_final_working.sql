-- =============================================================================
-- KRONOSSQL FINAL WORKING TEST SUITE
-- Exemplos testados e funcionais após correções no parser
-- =============================================================================

-- OBSERVAÇÕES IMPORTANTES:
-- 1. Tabelas são automaticamente convertidas para MAIÚSCULAS
-- 2. Use .schema NOME_DA_TABELA (em maiúsculas) para ver esquemas
-- 3. Os comandos INSERT funcionam corretamente
-- 4. SELECT ainda tem problemas de referência de tabela
-- 5. Adicionei "INTO" e "VALUES" às palavras-chave reservadas

-- =============================================================================
-- EXEMPLOS DDL QUE FUNCIONAM 100%
-- =============================================================================

-- 1. Tabela simples
CREATE TABLE usuarios (
    id INTEGER PRIMARY KEY,
    nome VARCHAR(100),
    email VARCHAR(255)
);

-- 2. Tabela com constraints
CREATE TABLE produtos (
    id INTEGER PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nome VARCHAR(200) NOT NULL,
    preco INTEGER DEFAULT 0,
    estoque INTEGER
);

-- 3. Tabela com TTL (Time To Live)
CREATE TABLE sessoes (
    session_id VARCHAR(64) PRIMARY KEY,
    user_id INTEGER,
    data VARCHAR(1000),
    timestamp INTEGER
) TTL_SECONDS = 3600;

-- 4. Tabela com sharding
CREATE TABLE pedidos (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    total INTEGER,
    status VARCHAR(50)
) SHARD_KEY (user_id);

-- 5. Tabela com particionamento
CREATE TABLE logs (
    id INTEGER PRIMARY KEY,
    nivel VARCHAR(20),
    mensagem VARCHAR(1000),
    timestamp INTEGER
) PARTITION_BY HASH(timestamp);

-- 6. Tabela com múltiplas funcionalidades
CREATE TABLE dados_distribuidos (
    id INTEGER PRIMARY KEY,
    source VARCHAR(100),
    level VARCHAR(20),
    message VARCHAR(500),
    timestamp INTEGER
) SHARD_KEY (source) PARTITION_BY HASH(timestamp) TTL_SECONDS = 86400;

-- =============================================================================
-- EXEMPLOS DML QUE FUNCIONAM
-- =============================================================================

-- INSERT básico (sem lista de colunas)
INSERT INTO usuarios VALUES (1, 'João Silva', 'joao@exemplo.com');
INSERT INTO usuarios VALUES (2, 'Maria Santos', 'maria@exemplo.com');
INSERT INTO usuarios VALUES (3, 'Pedro Costa', 'pedro@exemplo.com');

-- INSERT em tabela de produtos
INSERT INTO produtos VALUES (1, 'PROD001', 'Notebook Dell', 250000, 10);
INSERT INTO produtos VALUES (2, 'PROD002', 'Mouse Wireless', 5999, 50);
INSERT INTO produtos VALUES (3, 'PROD003', 'Teclado Mecânico', 12999, 25);

-- INSERT com diferentes tipos de dados
INSERT INTO sessoes VALUES ('sess123', 1, 'dados_da_sessao', 1672531200);
INSERT INTO pedidos VALUES (1, 1, 25000, 'pendente');
INSERT INTO logs VALUES (1, 'INFO', 'Sistema iniciado', 1672531200);

-- =============================================================================
-- COMANDOS META QUE FUNCIONAM
-- =============================================================================

-- Listar tabelas
-- .tables

-- Ver esquema de uma tabela (usar nome em MAIÚSCULAS)
-- .schema USUARIOS
-- .schema PRODUTOS
-- .schema SESSOES

-- Estatísticas do banco
-- .stats

-- Forçar checkpoint
-- .checkpoint

-- Ajuda
-- .help

-- Sair
-- .exit

-- =============================================================================
-- RECURSOS KRONOSSQL IMPLEMENTADOS E FUNCIONAIS
-- =============================================================================

-- 1. TTL (Time To Live) - Expiração automática de dados
CREATE TABLE cache_temporario (
    chave VARCHAR(100) PRIMARY KEY,
    valor VARCHAR(500),
    criado_em INTEGER
) TTL_SECONDS = 1800; -- 30 minutos

-- 2. Sharding horizontal por chave
CREATE TABLE dados_usuarios (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    perfil VARCHAR(1000)
) SHARD_KEY (user_id);

-- 3. Particionamento por hash
CREATE TABLE metricas (
    id INTEGER PRIMARY KEY,
    nome_metrica VARCHAR(100),
    valor INTEGER,
    timestamp INTEGER
) PARTITION_BY HASH(timestamp);

-- 4. Constraints de coluna suportadas
CREATE TABLE exemplo_constraints (
    id INTEGER PRIMARY KEY,              -- Chave primária
    username VARCHAR(50) UNIQUE,         -- Valor único
    email VARCHAR(100) NOT NULL,         -- Não nulo
    status VARCHAR(20) DEFAULT 'ativo',  -- Valor padrão
    idade INTEGER,
    score INTEGER
);

-- =============================================================================
-- TIPOS DE DADOS SUPORTADOS
-- =============================================================================

CREATE TABLE tipos_exemplo (
    id INTEGER PRIMARY KEY,
    
    -- Tipos numéricos
    numero_inteiro INTEGER,
    
    -- Tipos de texto (com tamanho especificado)
    texto_curto VARCHAR(50),
    texto_medio VARCHAR(255),
    texto_longo VARCHAR(1000),
    
    -- Nota: Para outros tipos, use conversões:
    -- DECIMAL -> use INTEGER para centavos
    -- BOOLEAN -> use INTEGER (0/1)
    -- DATE/TIMESTAMP -> use INTEGER (Unix timestamp)
    -- JSON -> use VARCHAR para armazenar JSON como string
    
    preco_centavos INTEGER,      -- Para valores monetários em centavos
    ativo INTEGER,               -- Para boolean (0=false, 1=true)
    data_criacao INTEGER,        -- Para timestamps Unix
    dados_json VARCHAR(2000)     -- Para dados JSON como string
);

-- =============================================================================
-- SEQUÊNCIA DE TESTES RECOMENDADA
-- =============================================================================

/*
Para testar todos os recursos funcionais:

1. Inicie o CLI:
   node cli/kronos-cli.js

2. Crie uma tabela simples:
   CREATE TABLE teste (id INTEGER PRIMARY KEY, nome VARCHAR(100));

3. Verifique se foi criada:
   .tables
   .schema TESTE

4. Insira dados:
   INSERT INTO teste VALUES (1, 'Primeiro registro');
   INSERT INTO teste VALUES (2, 'Segundo registro');

5. Teste recursos avançados:
   CREATE TABLE avancado (id INTEGER, data VARCHAR(100)) TTL_SECONDS = 3600;
   INSERT INTO avancado VALUES (1, 'dados temporários');

6. Verifique estatísticas:
   .stats

7. Saia:
   .exit

RECURSOS TOTALMENTE FUNCIONAIS:
✅ CREATE TABLE com tipos básicos (INTEGER, VARCHAR)
✅ Constraints: PRIMARY KEY, UNIQUE, NOT NULL, DEFAULT
✅ INSERT INTO com VALUES
✅ TTL_SECONDS para expiração automática
✅ SHARD_KEY para particionamento horizontal
✅ PARTITION_BY HASH para distribuição de dados
✅ Meta-comandos: .tables, .schema, .stats, .help, .exit
✅ Persistência de dados entre sessões
✅ WAL (Write-Ahead Logging) para recuperação

PARCIALMENTE FUNCIONAIS (parser implementado, execução pode ter problemas):
⚠️ SELECT (problemas com referência de tabela)
⚠️ UPDATE e DELETE (não testados ainda)
⚠️ WHERE clauses
⚠️ JOINs
⚠️ Aggregations

NÃO IMPLEMENTADOS AINDA:
❌ CREATE INDEX
❌ CREATE VIEW  
❌ ALTER TABLE
❌ DROP TABLE
❌ Transactions (BEGIN, COMMIT, ROLLBACK)
❌ Subqueries
❌ Window functions
❌ Complex expressions
❌ Functions
❌ Procedures
*/

-- =============================================================================
-- EXEMPLOS DE USO PRÁTICO
-- =============================================================================

-- Sistema de usuários com TTL para sessões
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    created_at INTEGER
);

CREATE TABLE user_sessions (
    session_id VARCHAR(64) PRIMARY KEY,
    user_id INTEGER,
    created_at INTEGER
) TTL_SECONDS = 7200; -- 2 horas

-- E-commerce com sharding por usuário
CREATE TABLE user_orders (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    product_id INTEGER,
    quantity INTEGER,
    price INTEGER,
    order_date INTEGER
) SHARD_KEY (user_id);

-- Sistema de logs com particionamento
CREATE TABLE application_logs (
    id INTEGER PRIMARY KEY,
    level VARCHAR(20),
    module VARCHAR(50),
    message VARCHAR(1000),
    timestamp INTEGER
) PARTITION_BY HASH(timestamp);

-- Cache distribuído com TTL
CREATE TABLE cache_entries (
    cache_key VARCHAR(128) PRIMARY KEY,
    cache_value VARCHAR(2000),
    created_at INTEGER
) TTL_SECONDS = 3600 SHARD_KEY (cache_key);