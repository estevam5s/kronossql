# 📖 Documentação Completa do KronosSQL

![KronosSQL Logo](public/Kronos.png)

## 📑 Índice
- [Introdução](#introdução)
- [Instalação e Configuração](#instalação-e-configuração)
- [Como Criar um Banco de Dados](#como-criar-um-banco-de-dados)
- [Executando Arquivos SQL](#executando-arquivos-sql)
- [Comandos Meta](#comandos-meta)
- [Linguagem SQL Suportada](#linguagem-sql-suportada)
- [Recursos Avançados do KronosSQL](#recursos-avançados-do-kronossql)
- [Exemplos Práticos](#exemplos-práticos)
- [Resolução de Problemas](#resolução-de-problemas)

---

## 🚀 Introdução

O **KronosSQL** é um sistema de banco de dados SQL distribuído e inovador, projetado para aplicações modernas que exigem alta performance, escalabilidade horizontal e recursos avançados como TTL (Time To Live), sharding automático e particionamento inteligente.

### Características Principais:
- ✅ **Sintaxe SQL Padrão** com extensões avançadas
- ✅ **TTL Automático** para expiração de dados
- ✅ **Sharding Horizontal** por chave
- ✅ **Particionamento Hash** inteligente
- ✅ **WAL (Write-Ahead Logging)** para durabilidade
- ✅ **MVCC (Multi-Version Concurrency Control)**
- ✅ **Interface CLI Interativa**
- ✅ **Suporte a Arquivos SQL**

---

## 📦 Instalação e Configuração

### Pré-requisitos
- Node.js 18.0 ou superior
- npm ou yarn

### Instalação
```bash
# Clone o repositório
git clone https://github.com/seu-usuario/kronos-sql.git
cd kronos-sql

# Instale as dependências
npm install

# Execute os testes (opcional)
npm test
```

### Verificação da Instalação
```bash
# Teste se o CLI está funcionando
node cli/kronos-cli.js
```

---

## 🗄️ Como Criar um Banco de Dados

### 1. Iniciando o KronosSQL CLI

```bash
node cli/kronos-cli.js
```

### 2. Criando Suas Primeiras Tabelas

#### Tabela Básica
```sql
CREATE TABLE usuarios (
    id INTEGER PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE,
    idade INTEGER,
    data_cadastro INTEGER
);
```

#### Tabela com Recursos Avançados
```sql
-- Tabela com TTL (dados expiram em 1 hora)
CREATE TABLE sessoes_usuario (
    session_id VARCHAR(64) PRIMARY KEY,
    user_id INTEGER NOT NULL,
    dados_sessao VARCHAR(2000),
    timestamp_criacao INTEGER
) TTL_SECONDS = 3600;
```

#### Tabela com Sharding
```sql
-- Dados distribuídos por user_id
CREATE TABLE pedidos (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    produto_id INTEGER,
    quantidade INTEGER,
    valor_total INTEGER,
    status VARCHAR(50)
) SHARD_KEY (user_id);
```

### 3. Inserindo Dados

```sql
-- Inserir usuários
INSERT INTO usuarios VALUES (1, 'João Silva', 'joao@email.com', 30, 1672531200);
INSERT INTO usuarios VALUES (2, 'Maria Santos', 'maria@email.com', 25, 1672531260);
INSERT INTO usuarios VALUES (3, 'Pedro Costa', 'pedro@email.com', 35, 1672531320);

-- Inserir sessões
INSERT INTO sessoes_usuario VALUES ('sess_123abc', 1, '{"tema":"escuro","idioma":"pt"}', 1672531200);

-- Inserir pedidos
INSERT INTO pedidos VALUES (1, 1, 101, 2, 5000, 'pendente');
INSERT INTO pedidos VALUES (2, 2, 102, 1, 2500, 'pago');
```

### 4. Verificando Seus Dados

```sql
-- Listar todas as tabelas
.tables

-- Ver estrutura de uma tabela
.schema USUARIOS

-- Verificar estatísticas do banco
.stats
```

---

## 📄 Executando Arquivos SQL

### Método 1: Usando o Comando .load

```bash
# No CLI do KronosSQL
.load meu_arquivo.sql
```

### Método 2: Redirecionamento de Input

```bash
# No terminal do sistema
node cli/kronos-cli.js < meu_arquivo.sql
```

### Método 3: Pipe com Echo

```bash
# Para comandos simples
echo "CREATE TABLE teste (id INTEGER); INSERT INTO teste VALUES (1);" | node cli/kronos-cli.js
```

### Exemplo de Arquivo SQL Completo

Crie um arquivo chamado `setup_database.sql`:

```sql
-- setup_database.sql
-- Configuração inicial do banco de dados

-- Limpar dados anteriores (se necessário)
-- DROP TABLE IF EXISTS usuarios;
-- DROP TABLE IF EXISTS produtos;
-- DROP TABLE IF EXISTS pedidos;

-- Criar tabela de usuários
CREATE TABLE usuarios (
    id INTEGER PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    nome_completo VARCHAR(200),
    data_nascimento INTEGER,
    data_cadastro INTEGER,
    status INTEGER DEFAULT 1
);

-- Criar tabela de produtos
CREATE TABLE produtos (
    id INTEGER PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nome VARCHAR(200) NOT NULL,
    descricao VARCHAR(1000),
    preco INTEGER NOT NULL,
    estoque INTEGER DEFAULT 0,
    categoria VARCHAR(100),
    ativo INTEGER DEFAULT 1
);

-- Criar tabela de pedidos com sharding
CREATE TABLE pedidos (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    data_pedido INTEGER,
    valor_total INTEGER,
    status VARCHAR(50) DEFAULT 'pendente',
    observacoes VARCHAR(500)
) SHARD_KEY (user_id);

-- Criar tabela de logs com particionamento e TTL
CREATE TABLE logs_sistema (
    id INTEGER PRIMARY KEY,
    nivel VARCHAR(20),
    modulo VARCHAR(50),
    mensagem VARCHAR(1000),
    timestamp INTEGER,
    detalhes VARCHAR(2000)
) PARTITION_BY HASH(timestamp) TTL_SECONDS = 604800; -- 7 dias

-- Inserir dados iniciais
INSERT INTO usuarios VALUES (1, 'admin', 'admin@sistema.com', 'Administrador', 0, 1672531200, 1);
INSERT INTO usuarios VALUES (2, 'joao.silva', 'joao@email.com', 'João Silva', 694224000, 1672531260, 1);
INSERT INTO usuarios VALUES (3, 'maria.santos', 'maria@email.com', 'Maria Santos', 725846400, 1672531320, 1);

INSERT INTO produtos VALUES (1, 'PROD001', 'Notebook Dell Inspiron', 'Notebook com 8GB RAM, SSD 256GB', 299999, 10, 'Informática', 1);
INSERT INTO produtos VALUES (2, 'PROD002', 'Mouse Wireless Logitech', 'Mouse sem fio com sensor óptico', 7999, 50, 'Periféricos', 1);
INSERT INTO produtos VALUES (3, 'PROD003', 'Teclado Mecânico RGB', 'Teclado mecânico com iluminação', 15999, 25, 'Periféricos', 1);

INSERT INTO pedidos VALUES (1, 2, 1672531200, 299999, 'pago', 'Entrega expressa');
INSERT INTO pedidos VALUES (2, 3, 1672531260, 23998, 'processando', 'Mouse e teclado');

INSERT INTO logs_sistema VALUES (1, 'INFO', 'AUTH', 'Usuário admin logado', 1672531200, '{"ip":"192.168.1.10","user_agent":"CLI"}');
INSERT INTO logs_sistema VALUES (2, 'INFO', 'ORDER', 'Novo pedido criado', 1672531260, '{"pedido_id":1,"user_id":2}');
```

Execute o arquivo:

```bash
node cli/kronos-cli.js < setup_database.sql
```

---

## 🛠️ Comandos Meta

Os comandos meta são comandos especiais que começam com ponto (.) e controlam o comportamento do CLI:

| Comando | Descrição | Exemplo |
|---------|-----------|---------|
| `.help` | Mostra ajuda completa | `.help` |
| `.exit` ou `.quit` | Sai do KronosSQL | `.exit` |
| `.tables` | Lista todas as tabelas | `.tables` |
| `.schema [tabela]` | Mostra estrutura da tabela | `.schema USUARIOS` |
| `.stats` | Estatísticas do banco | `.stats` |
| `.load <arquivo>` | Executa arquivo SQL | `.load dados.sql` |
| `.checkpoint` | Força checkpoint do WAL | `.checkpoint` |
| `.explain <sql>` | Plano de execução da query | `.explain SELECT * FROM usuarios` |

---

## 📝 Linguagem SQL Suportada

### Tipos de Dados

| Tipo | Descrição | Exemplo |
|------|-----------|---------|
| `INTEGER` | Números inteiros | `idade INTEGER` |
| `VARCHAR(n)` | Texto com tamanho máximo | `nome VARCHAR(100)` |

**Nota:** Para outros tipos de dados, use conversões:
- **Decimal/Money:** Use `INTEGER` para centavos (ex: R$ 10,50 = 1050)
- **Boolean:** Use `INTEGER` (0 = false, 1 = true)
- **Date/Timestamp:** Use `INTEGER` para Unix timestamps
- **JSON:** Use `VARCHAR` para armazenar JSON como string

### Constraints Suportadas

```sql
CREATE TABLE exemplo (
    id INTEGER PRIMARY KEY,           -- Chave primária
    email VARCHAR(100) UNIQUE,        -- Valor único
    nome VARCHAR(50) NOT NULL,        -- Não pode ser nulo
    status VARCHAR(20) DEFAULT 'ativo', -- Valor padrão
    idade INTEGER                     -- Opcional
);
```

### Comandos DML (Data Manipulation Language)

#### INSERT
```sql
-- Sintaxe básica
INSERT INTO tabela VALUES (valor1, valor2, valor3);

-- Exemplos
INSERT INTO usuarios VALUES (1, 'João', 'joao@email.com');
INSERT INTO produtos VALUES (1, 'PROD001', 'Notebook', 250000, 10);
```

#### SELECT (em desenvolvimento)
```sql
-- Básico
SELECT * FROM usuarios;
SELECT nome, email FROM usuarios;

-- Com condições
SELECT * FROM usuarios WHERE idade > 25;
```

#### UPDATE e DELETE (planejado)
```sql
-- UPDATE (futuro)
UPDATE usuarios SET idade = 31 WHERE id = 1;

-- DELETE (futuro)
DELETE FROM usuarios WHERE id = 1;
```

---

## 🌟 Recursos Avançados do KronosSQL

### 1. TTL (Time To Live)

O TTL permite que dados sejam automaticamente removidos após um período:

```sql
-- Cache que expira em 30 minutos
CREATE TABLE cache_dados (
    chave VARCHAR(128) PRIMARY KEY,
    valor VARCHAR(2000),
    timestamp_criacao INTEGER
) TTL_SECONDS = 1800;

-- Sessões que expiram em 2 horas
CREATE TABLE user_sessions (
    session_id VARCHAR(64) PRIMARY KEY,
    user_id INTEGER,
    dados VARCHAR(1000)
) TTL_SECONDS = 7200;
```

### 2. Sharding Horizontal

Distribui dados automaticamente baseado em uma chave:

```sql
-- Pedidos distribuídos por usuário
CREATE TABLE pedidos_distribuidos (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    produto VARCHAR(100),
    quantidade INTEGER
) SHARD_KEY (user_id);

-- Logs distribuídos por servidor
CREATE TABLE logs_distribuidos (
    id INTEGER PRIMARY KEY,
    servidor VARCHAR(50),
    nivel VARCHAR(20),
    mensagem VARCHAR(500)
) SHARD_KEY (servidor);
```

### 3. Particionamento Hash

Melhora performance para grandes volumes de dados:

```sql
-- Analytics particionado por timestamp
CREATE TABLE metricas (
    id INTEGER PRIMARY KEY,
    metric_name VARCHAR(100),
    valor INTEGER,
    timestamp INTEGER
) PARTITION_BY HASH(timestamp);

-- Auditoria particionada por data
CREATE TABLE auditoria (
    id INTEGER PRIMARY KEY,
    tabela VARCHAR(50),
    operacao VARCHAR(20),
    data_operacao INTEGER
) PARTITION_BY HASH(data_operacao);
```

### 4. Recursos Combinados

```sql
-- Sistema completo: TTL + Sharding + Particionamento
CREATE TABLE eventos_temporarios (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    tipo_evento VARCHAR(50),
    dados VARCHAR(1000),
    timestamp INTEGER
) SHARD_KEY (user_id) 
  PARTITION_BY HASH(timestamp) 
  TTL_SECONDS = 86400; -- 24 horas
```

---

## 💡 Exemplos Práticos

### Exemplo 1: Sistema de E-commerce

```sql
-- Usuários
CREATE TABLE usuarios (
    id INTEGER PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    nome VARCHAR(100) NOT NULL,
    data_cadastro INTEGER
);

-- Produtos
CREATE TABLE produtos (
    id INTEGER PRIMARY KEY,
    sku VARCHAR(50) UNIQUE NOT NULL,
    nome VARCHAR(200) NOT NULL,
    preco INTEGER NOT NULL,
    estoque INTEGER DEFAULT 0
);

-- Carrinho de compras com TTL (expira em 24h)
CREATE TABLE carrinho (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    produto_id INTEGER,
    quantidade INTEGER,
    data_adicao INTEGER
) TTL_SECONDS = 86400;

-- Pedidos com sharding por usuário
CREATE TABLE pedidos (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    total INTEGER,
    status VARCHAR(50),
    data_pedido INTEGER
) SHARD_KEY (user_id);
```

### Exemplo 2: Sistema de Logs

```sql
-- Logs de aplicação com particionamento e TTL
CREATE TABLE application_logs (
    id INTEGER PRIMARY KEY,
    nivel VARCHAR(20),
    servico VARCHAR(100),
    mensagem VARCHAR(1000),
    timestamp INTEGER,
    metadata VARCHAR(500)
) PARTITION_BY HASH(timestamp) TTL_SECONDS = 2592000; -- 30 dias

-- Métricas de performance
CREATE TABLE metricas_performance (
    id INTEGER PRIMARY KEY,
    endpoint VARCHAR(200),
    tempo_resposta INTEGER,
    status_code INTEGER,
    timestamp INTEGER
) PARTITION_BY HASH(endpoint);
```

### Exemplo 3: Sistema de Cache Distribuído

```sql
-- Cache principal com TTL
CREATE TABLE cache_principal (
    chave VARCHAR(255) PRIMARY KEY,
    valor VARCHAR(5000),
    timestamp_criacao INTEGER,
    hits INTEGER DEFAULT 0
) TTL_SECONDS = 3600; -- 1 hora

-- Cache de sessões
CREATE TABLE cache_sessoes (
    session_id VARCHAR(64) PRIMARY KEY,
    user_id INTEGER,
    dados_sessao VARCHAR(2000),
    ultimo_acesso INTEGER
) SHARD_KEY (session_id) TTL_SECONDS = 1800; -- 30 minutos
```

---

## 🔧 Resolução de Problemas

### Problemas Comuns

#### 1. "Parse error: Expected KEYWORD, got IDENTIFIER"
**Causa:** Palavra-chave SQL não reconhecida
**Solução:** Verifique se a palavra está em `src/reserved-words.json`

#### 2. "Table 'NOME' does not exist"
**Causa:** Nomes de tabela são convertidos para maiúsculas
**Solução:** Use `.schema NOME_MAIUSCULO` para verificar tabelas

#### 3. "EBADF: bad file descriptor, fsync"
**Causa:** Problema na finalização do WAL
**Solução:** Este é um warning, não afeta a funcionalidade

#### 4. WAL Corrompido
**Causa:** Desligamento inesperado durante escrita
**Solução:** 
```bash
# Remover dados corrompidos (CUIDADO: perde dados)
rm -rf kronos-data/
```

### Dicas de Performance

1. **Use TTL** para dados temporários para evitar crescimento excessivo
2. **Configure SHARD_KEY** para tabelas grandes com acesso por usuário/entidade
3. **Use PARTITION_BY HASH** para dados com consultas por timestamp
4. **Execute .checkpoint** periodicamente para otimizar WAL

### Debug e Monitoramento

```sql
-- Verificar estatísticas
.stats

-- Forçar checkpoint
.checkpoint

-- Ver estrutura da tabela
.schema NOME_TABELA

-- Listar todas as tabelas
.tables
```

---

## 📚 Recursos Adicionais

### Arquivos de Exemplo
- `test_kronos_final_working.sql` - Exemplos funcionais completos
- `test_kronos_comprehensive.sql` - Suite de testes abrangente

### Estrutura do Projeto
```
kronos-sql/
├── cli/                    # Interface de linha de comando
├── src/
│   ├── lexer/             # Analisador léxico
│   ├── parser/            # Analisador sintático
│   ├── storage/           # Engine de armazenamento
│   └── reserved-words.json # Palavras-chave SQL
├── public/
│   └── Kronos.png         # Logo do projeto
└── test_*.sql             # Arquivos de teste e exemplos
```

### Contribuindo
1. Fork o projeto
2. Crie uma branch para sua feature
3. Faça commit das mudanças
4. Push para a branch
5. Abra um Pull Request

---

**KronosSQL** - Sistema de Banco de Dados SQL Distribuído  
© 2024 - Documentação em Português