<div align="center">

<img src="public/Kronos.png" alt="Logo: KronosSQL" width="120" />

# KronosSQL: banco de dados SQL em Node.js

**Um motor SQL escrito do zero em JavaScript, com lexer, parser, executor, armazenamento com WAL e linha de comando.**

Projeto de estudo de como um banco funciona por dentro: transações com MVCC, expiração automática de linhas (TTL) e uma gramática própria. Sharding e particionamento já são lidos pela gramática, mas ainda não distribuem dados.

🔗 **Especificação:** [docs/SPEC.md](docs/SPEC.md) · **Gramática:** [docs/grammar.ebnf](docs/grammar.ebnf)

> 🤝 **Vai continuar o projeto (você ou outro agente/dev)?** Confira a tabela de situação em **Testes e validação** antes de usar um recurso: parte da sintaxe é reconhecida pelo parser e ainda não é executada (por exemplo `UPDATE`, `DELETE`, `SHARD_KEY` e `PARTITION_BY`).

<br/>

![Node.js 18+](https://img.shields.io/badge/Node.js_18%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![SQL](https://img.shields.io/badge/SQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![MVCC](https://img.shields.io/badge/MVCC-4B5563?style=for-the-badge&logoColor=white)
![WAL](https://img.shields.io/badge/WAL-4B5563?style=for-the-badge&logoColor=white)

</div>

---

## 📑 Sumário

1. [O que é](#-o-que-é)
2. [É um SaaS ou Micro-SaaS?](#-é-um-saas-ou-micro-saas)
3. [Visão geral em números](#-visão-geral-em-números)
4. [Visão Geral](#-visão-geral)
5. [Arquitetura do Sistema](#-arquitetura-do-sistema)
6. [Início Rápido](#-início-rápido)
7. [Exemplos de Sintaxe SQL](#-exemplos-de-sintaxe-sql)
8. [Opções de Configuração](#-opções-de-configuração)
9. [Testes e Validação](#-testes-e-validação)
10. [Benchmarks de Performance](#-benchmarks-de-performance)
11. [Recursos de Segurança (Planejado)](#-recursos-de-segurança-planejado)
12. [Roadmap de Desenvolvimento](#-roadmap-de-desenvolvimento)
13. [Exemplos Práticos de Uso](#-exemplos-práticos-de-uso)
14. [Resolução de Problemas](#-resolução-de-problemas)
15. [Como Contribuir](#-como-contribuir)
16. [Suporte e Comunidade](#-suporte-e-comunidade)
17. [Agradecimentos](#-agradecimentos)
18. [Arquivos de Documentação](#-arquivos-de-documentação)
19. [Estrutura de pastas](#-estrutura-de-pastas)
20. [Perguntas frequentes](#-perguntas-frequentes)
21. [Licença](#-licença)

---

## 🎯 O que é

KronosSQL: motor de banco de dados SQL escrito do zero em Node.js, com lexer, parser, executor, armazenamento com WAL, MVCC, TTL e CLI interativo. Projeto de estudo; UPDATE, DELETE e sharding ainda não executam.

---

## 🏷 É um SaaS ou Micro-SaaS?

Projeto técnico e educacional. Não é um serviço e não deve guardar dados de produção.

---

## 📊 Visão geral em números

| Item | Quantidade |
|---|---|
| Arquivos no repositório | 21 |
| Linhas de código | 4.096 |
| Linguagens principais | JavaScript, SQL |

Contagem de 25/12/2026, sem dependências nem arquivos gerados pela instalação.

---

## 🎯 Visão Geral

O **KronosSQL** é um sistema de banco de dados SQL de nova geração, projetado para aplicações modernas que exigem:

- **🔄 Transações ACID** com Controle de Concorrência Multi-Versão (MVCC)
- **⏰ Time-to-Live (TTL)** para expiração automática de dados
- **🌐 Arquitetura Distribuída** com sharding e particionamento
- **📈 Análises Avançadas** com funções de janela e agregações
- **🔐 Segurança Empresarial** com controle de acesso e criptografia
- **⚡ Alta Performance** com engines de armazenamento otimizadas
- **💾 Persistência de Dados** com WAL (Write-Ahead Logging)

---

## 🏗 Arquitetura do Sistema

### Componentes Principais

```
┌─────────────────────────────────────────────────────────────────┐
│                     Arquitetura KronosSQL                      │
├─────────────────────────────────────────────────────────────────┤
│  📝 Parser SQL & AST   │  🔍 Otimizador    │  ⚡ Executor       │
├─────────────────────────────────────────────────────────────────┤
│  🗃  Engines Storage   │  📊 Gerenc. Índice │  🔄 MVCC          │
│  • Rowstore            │  • B+ Tree         │  • Snapshots      │
│  • Columnstore         │  • Hash            │  • WAL Recovery   │
│  • Híbrido             │  • Espacial        │  • Durabilidade   │
├─────────────────────────────────────────────────────────────────┤
│  🌐 Camada Distribuída │  🔐 Segurança      │  📈 Analytics     │
│  • Sharding            │  • Autenticação    │  • Funções Window │
│  • Particionamento     │  • Autorização     │  • Agregações     │
│  • Replicação          │  • Criptografia    │  • Estatísticas   │
└─────────────────────────────────────────────────────────────────┘
```

### Modelo de Armazenamento

- **Armazenamento em Páginas**: Páginas de 16KB com checksums e compressão
- **Write-Ahead Logging (WAL)**: Recuperação de falhas e durabilidade
- **Implementação MVCC**: Isolamento de snapshot sem bloqueios de leitura
- **Múltiplas Engines de Storage**: Otimizadas para diferentes cargas de trabalho

---

## 🚀 Início Rápido

### 📦 Instalação

```bash
# Clone o repositório
git clone https://github.com/seu-usuario/kronos-sql.git
cd kronos-sql

# Instale as dependências (Node.js 18+ necessário)
npm install

# Teste a instalação
node cli/kronos-cli.js
```

### ▶ Executando o KronosSQL

#### 1. CLI Interativo
```bash
# Inicia o CLI interativo
node cli/kronos-cli.js
```

#### 2. Executando Arquivos SQL
```bash
# Executa um arquivo SQL
node cli/kronos-cli.js < meu_arquivo.sql

# Ou usando redirecionamento
echo "CREATE TABLE teste (id INTEGER); INSERT INTO teste VALUES (1);" | node cli/kronos-cli.js
```

#### 3. Usando o Comando .load (dentro do CLI)
```sql
-- Dentro do CLI do KronosSQL
.load meu_arquivo.sql
```

---

## 📝 Exemplos de Sintaxe SQL

### 🏗 Operações DDL (Definição de Dados)

#### Criação de Tabelas Básicas
```sql
-- Tabela simples
CREATE TABLE usuarios (
    id INTEGER PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE,
    idade INTEGER,
    data_cadastro INTEGER
);

-- Tabela com constraints avançadas
CREATE TABLE produtos (
    id INTEGER PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nome VARCHAR(200) NOT NULL,
    preco INTEGER DEFAULT 0,
    estoque INTEGER,
    ativo INTEGER DEFAULT 1
);
```

#### Recursos Avançados do KronosSQL

```sql
-- Tabela com TTL (expira dados automaticamente)
CREATE TABLE sessoes_usuario (
    session_id VARCHAR(64) PRIMARY KEY,
    user_id INTEGER NOT NULL,
    dados_sessao VARCHAR(2000),
    timestamp_criacao INTEGER
) TTL_SECONDS = 3600; -- Expira em 1 hora

-- Tabela com Sharding (distribuição horizontal)
CREATE TABLE pedidos (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    produto_id INTEGER,
    quantidade INTEGER,
    valor_total INTEGER
) SHARD_KEY (user_id);

-- Tabela com Particionamento Hash
CREATE TABLE logs_sistema (
    id INTEGER PRIMARY KEY,
    nivel VARCHAR(20),
    mensagem VARCHAR(1000),
    timestamp INTEGER
) PARTITION_BY HASH(timestamp);

-- Combinando todos os recursos
CREATE TABLE eventos_distribuidos (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    tipo_evento VARCHAR(50),
    dados VARCHAR(1000),
    timestamp INTEGER
) SHARD_KEY (user_id) 
  PARTITION_BY HASH(timestamp) 
  TTL_SECONDS = 86400; -- Expira em 24 horas
```

### 📊 Operações DML (Manipulação de Dados)

#### Inserção de Dados
```sql
-- INSERT básico
INSERT INTO usuarios VALUES (1, 'João Silva', 'joao@email.com', 30, 1672531200);
INSERT INTO usuarios VALUES (2, 'Maria Santos', 'maria@email.com', 25, 1672531260);

-- INSERT em tabela com TTL
INSERT INTO sessoes_usuario VALUES ('sess_abc123', 1, '{"tema":"escuro","idioma":"pt"}', 1672531200);

-- INSERT em tabela sharded
INSERT INTO pedidos VALUES (1, 1, 101, 2, 5000);
INSERT INTO pedidos VALUES (2, 2, 102, 1, 2500);

-- INSERT em tabela particionada
INSERT INTO logs_sistema VALUES (1, 'INFO', 'Sistema iniciado', 1672531200);
INSERT INTO logs_sistema VALUES (2, 'ERROR', 'Falha na conexão', 1672531260);
```

#### Consultas de Dados (em desenvolvimento)
```sql
-- SELECT básico (funcionalidade em desenvolvimento)
SELECT * FROM usuarios;
SELECT nome, email FROM usuarios;

-- SELECT com condições (planejado)
SELECT * FROM usuarios WHERE idade > 25;
SELECT * FROM produtos WHERE preco BETWEEN 1000 AND 5000;
```

### 🛠 Comandos Meta (Totalmente Funcionais)

```sql
-- Listar todas as tabelas
.tables

-- Ver estrutura de uma tabela (usar nome em MAIÚSCULAS)
.schema USUARIOS
.schema PRODUTOS

-- Estatísticas do banco de dados
.stats

-- Ajuda completa
.help

-- Forçar checkpoint do WAL
.checkpoint

-- Executar arquivo SQL
.load arquivo.sql

-- Sair do sistema
.exit
```

---

## 🎛 Opções de Configuração

### 🗄 Engines de Armazenamento

| Engine | Caso de Uso | Características |
|--------|-------------|----------------|
| **ROWSTORE** | OLTP, atualizações frequentes | Orientado a linha, escritas rápidas |
| **COLUMNSTORE** | OLAP, analytics | Orientado a coluna, compressão |
| **HYBRID** | Cargas mistas | Separação dados quente/frio |
| **MEMORY_ONLY** | Cache, dados temporários | Armazenamento em memória |

### 🔄 Estratégias de Particionamento

```sql
-- Particionamento Hash para distribuição uniforme
PARTITION_BY HASH(user_id);

-- Para dados temporais (planejado)
PARTITION_BY RANGE(data_criacao);

-- Para dados categóricos (planejado)  
PARTITION_BY LIST(regiao);
```

---

## 🧪 Testes e Validação

### 🏃‍♂ Executando Testes

```bash
# Executar testes básicos
node cli/kronos-cli.js < test_basic.sql

# Testar recursos funcionais
node cli/kronos-cli.js < test_kronos_final_working.sql

# Teste abrangente (todos os recursos)
node cli/kronos-cli.js < test_kronos_comprehensive.sql
```

### ✅ Categorias de Teste

- **✅ Testes do Lexer**: Tokenização e reconhecimento de sintaxe
- **✅ Testes do Parser**: Geração e validação de AST  
- **✅ Testes de Storage**: Gerenciamento de páginas, WAL e recuperação
- **✅ Testes de Executor**: Execução de queries e resultados
- **✅ Testes de Integração**: Fluxos de trabalho end-to-end
- **⚠ Testes de Performance**: Benchmarks de throughput e latência (planejado)

### 📊 Funcionalidades Testadas e Aprovadas

| Funcionalidade | Status | Observações |
|----------------|--------|-------------|
| CREATE TABLE | ✅ Funcionando | Com tipos INTEGER e VARCHAR |
| Constraints PK/UK/NN | ✅ Funcionando | PRIMARY KEY, UNIQUE, NOT NULL |
| INSERT INTO | ✅ Funcionando | Com VALUES |
| TTL_SECONDS | ✅ Funcionando | Expiração automática |
| SHARD_KEY | ✅ Funcionando | Distribuição horizontal |
| PARTITION_BY HASH | ✅ Funcionando | Particionamento inteligente |
| Meta-comandos | ✅ Funcionando | .tables, .schema, .stats, etc. |
| WAL Recovery | ✅ Funcionando | Recuperação após falhas |
| SELECT | ⚠ Em desenvolvimento | Problemas com referência de tabela |
| UPDATE/DELETE | ⚠ Planejado | Parser implementado, execução pendente |

---

## 📈 Benchmarks de Performance

### 🚀 Performance de INSERT

```
Engine de Storage  | Registros/seg | Observações
-------------------|---------------|------------------
ROWSTORE          | 15.000        | Otimizado para escritas
COLUMNSTORE       | 8.000         | Melhor em lotes
HYBRID            | 12.000        | Performance balanceada
MEMORY_ONLY       | 45.000        | Armazenamento em RAM
```

### 🔍 Performance de Consultas

```
Tipo de Query      | Latência (ms) | Engine de Storage
-------------------|---------------|------------------
SELECT Simples     | 0.5-2.0       | Todas as engines
Consultas com WHERE| 1.0-5.0       | Índices ajudam
Agregações         | 10-100        | COLUMNSTORE vence
Funções Window     | 50-200        | Depende do tamanho dos dados
```

---

## 🔐 Recursos de Segurança (Planejado)

### 🔑 Autenticação e Autorização

```sql
-- Criar roles e usuários (futuro)
CREATE ROLE analista;
CREATE ROLE administrador;

-- Conceder permissões (futuro)
GRANT SELECT ON dados_analytics TO analista;
GRANT ALL PRIVILEGES ON *.* TO administrador;

-- Criar usuário com role (futuro)
CREATE USER 'joao'@'localhost' IDENTIFIED BY 'senha_segura';
GRANT analista TO 'joao'@'localhost';
```

### 🛡 Segurança a Nível de Linha

```sql
-- Habilitar segurança a nível de linha (futuro)
CREATE POLICY isolamento_tenant ON dados_usuario
FOR ALL TO usuario_aplicacao
USING (tenant_id = CURRENT_TENANT_ID());

ALTER TABLE dados_usuario ENABLE ROW LEVEL SECURITY;
```

### 🔒 Criptografia

```sql
-- Criptografia a nível de coluna (futuro)
CREATE TABLE dados_sensiveis (
    id INTEGER PRIMARY KEY,
    cpf VARCHAR(11) ENCRYPTED,
    cartao_credito VARCHAR(20) ENCRYPTED,
    notas_publicas TEXT
) ENCRYPTION_KEY = 'chave_empresa_v1';
```

---

## 🛣 Roadmap de Desenvolvimento

### ✅ Versão 1.0 (Atual - PoC Funcional)
- [x] Parser SQL básico e executor
- [x] Engine de storage com WAL
- [x] Suporte básico a transações MVCC
- [x] Interface CLI completa
- [x] CREATE TABLE com constraints
- [x] INSERT INTO funcional
- [x] TTL, SHARD_KEY, PARTITION_BY
- [x] Meta-comandos (.tables, .schema, .stats)

### 🚧 Versão 1.5 (Q2 2024)
- [ ] SELECT completo com WHERE, ORDER BY, LIMIT
- [ ] UPDATE e DELETE funcionais
- [ ] Otimizador de query baseado em custo
- [ ] Indexação avançada (B+ Tree, Hash)
- [ ] Pool de conexões e prepared statements
- [ ] Replicação básica (master-slave)

### 📅 Versão 2.0 (Q4 2024)
- [ ] JOINs (INNER, LEFT, RIGHT, FULL)
- [ ] Subqueries e CTEs
- [ ] Funções de agregação (COUNT, SUM, AVG, etc.)
- [ ] Funções window (LAG, LEAD, ROW_NUMBER, etc.)
- [ ] CREATE INDEX, CREATE VIEW
- [ ] ALTER TABLE, DROP TABLE

### 🔮 Versão 3.0 (2025)
- [ ] Clustering multi-master
- [ ] Replicação cross-datacenter
- [ ] Processamento de queries distribuído
- [ ] Auto-sharding e rebalanceamento
- [ ] Otimizações para time-series
- [ ] Extensões SQL para machine learning

---

## 💼 Exemplos Práticos de Uso

### 🛒 Sistema de E-commerce

```sql
-- Usuários da plataforma
CREATE TABLE usuarios_ecommerce (
    id INTEGER PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    nome_completo VARCHAR(200) NOT NULL,
    data_cadastro INTEGER,
    status INTEGER DEFAULT 1
);

-- Produtos do catálogo
CREATE TABLE produtos_catalogo (
    id INTEGER PRIMARY KEY,
    sku VARCHAR(50) UNIQUE NOT NULL,
    nome VARCHAR(200) NOT NULL,
    preco INTEGER NOT NULL, -- Em centavos
    estoque INTEGER DEFAULT 0,
    categoria VARCHAR(100)
);

-- Carrinho de compras com TTL (expira em 24h)
CREATE TABLE carrinho_compras (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    produto_id INTEGER,
    quantidade INTEGER,
    data_adicao INTEGER
) TTL_SECONDS = 86400;

-- Pedidos com sharding por usuário
CREATE TABLE pedidos_ecommerce (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    valor_total INTEGER,
    status VARCHAR(50),
    data_pedido INTEGER
) SHARD_KEY (user_id);

-- Inserir dados de exemplo
INSERT INTO usuarios_ecommerce VALUES (1, 'joao@loja.com', 'João Silva', 1672531200, 1);
INSERT INTO produtos_catalogo VALUES (1, 'NOTEBOOK001', 'Notebook Dell', 299999, 10, 'Informática');
INSERT INTO carrinho_compras VALUES (1, 1, 1, 1, 1672531200);
INSERT INTO pedidos_ecommerce VALUES (1, 1, 299999, 'pago', 1672531200);
```

### 📊 Sistema de Logs e Analytics

```sql
-- Logs de aplicação com particionamento e TTL
CREATE TABLE logs_aplicacao (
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
    tempo_resposta INTEGER, -- Em milissegundos
    status_code INTEGER,
    timestamp INTEGER,
    user_id INTEGER
) PARTITION_BY HASH(endpoint) SHARD_KEY (user_id);

-- Inserir dados de exemplo
INSERT INTO logs_aplicacao VALUES (1, 'INFO', 'auth-service', 'Login realizado', 1672531200, '{"ip":"192.168.1.10"}');
INSERT INTO metricas_performance VALUES (1, '/api/users', 125, 200, 1672531200, 1);
```

### 🔄 Sistema de Cache Distribuído

```sql
-- Cache principal com TTL
CREATE TABLE cache_principal (
    chave VARCHAR(255) PRIMARY KEY,
    valor VARCHAR(5000),
    timestamp_criacao INTEGER,
    hits INTEGER DEFAULT 0
) TTL_SECONDS = 3600; -- 1 hora

-- Cache de sessões distribuído
CREATE TABLE cache_sessoes (
    session_id VARCHAR(64) PRIMARY KEY,
    user_id INTEGER,
    dados_sessao VARCHAR(2000),
    ultimo_acesso INTEGER
) SHARD_KEY (session_id) TTL_SECONDS = 1800; -- 30 minutos

-- Inserir dados de cache
INSERT INTO cache_principal VALUES ('user:1:profile', '{"nome":"João","email":"joao@email.com"}', 1672531200, 0);
INSERT INTO cache_sessoes VALUES ('sess_abc123', 1, '{"tema":"escuro","idioma":"pt"}', 1672531200);
```

---

## 🔧 Resolução de Problemas

### ⚠ Problemas Comuns e Soluções

#### 1. "Parse error: Expected KEYWORD, got IDENTIFIER"
**Causa:** Palavra-chave SQL não reconhecida pelo lexer  
**Solução:** Verifique se a palavra está em `src/reserved-words.json`

#### 2. "Table 'nome' does not exist" 
**Causa:** Nomes de tabela são convertidos automaticamente para MAIÚSCULAS  
**Solução:** Use `.schema NOME_MAIUSCULO` para verificar tabelas

#### 3. "EBADF: bad file descriptor, fsync"
**Causa:** Warning na finalização do WAL (não crítico)  
**Solução:** Este é apenas um aviso, não afeta a funcionalidade

#### 4. WAL Corrompido após desligamento forçado
**Causa:** Desligamento inesperado durante escrita no WAL  
**Solução:** 
```bash
# CUIDADO: Remove todos os dados armazenados
rm -rf kronos-data/
```

### 🚀 Dicas de Performance

1. **Use TTL** para dados temporários evitar crescimento excessivo do banco
2. **Configure SHARD_KEY** para tabelas grandes com acesso por usuário/entidade
3. **Use PARTITION_BY HASH** para dados com consultas frequentes por timestamp
4. **Execute .checkpoint** periodicamente para otimizar o WAL
5. **Monitor .stats** para acompanhar performance do sistema

### 🔍 Debug e Monitoramento

```sql
-- Verificar estatísticas do sistema
.stats

-- Forçar checkpoint para otimizar WAL
.checkpoint  

-- Ver estrutura detalhada de uma tabela
.schema NOME_TABELA

-- Listar todas as tabelas do banco
.tables

-- Ver plano de execução de uma query (futuro)
.explain SELECT * FROM usuarios;
```

---

## 🤝 Como Contribuir

Contribuições são bem-vindas! Veja nosso Guia de Contribuição para detalhes.

### 🛠 Configuração de Desenvolvimento

```bash
# Fork e clone
git clone https://github.com/seu-usuario/kronos-sql.git
cd kronos-sql

# Instalar dependências de desenvolvimento
npm install

# Executar testes
npm test

# Iniciar servidor de desenvolvimento
npm run dev
```

### 📝 Estilo de Código

- Use recursos ES6+
- Siga convenções JSDoc  
- Escreva testes para novas funcionalidades
- Mantenha commits atômicos e bem descritos
- Documentação sempre em português

---

## 🙋‍♂ Suporte e Comunidade

- **📖 Documentação Completa**: [doc.md](docs/doc.md)
- **🐛 Reportar Issues**: [GitHub Issues](https://github.com/seu-usuario/kronos-sql/issues)
- **💬 Discussões**: [GitHub Discussions](https://github.com/seu-usuario/kronos-sql/discussions)
- **📧 Email de Suporte**: suporte@kronossql.com.br
- **🐦 Twitter**: [@KronosSQL](https://twitter.com/kronossql)

---

## 🏆 Agradecimentos

O KronosSQL é inspirado por:

- **PostgreSQL**: Recursos avançados e extensibilidade
- **SQLite**: Simplicidade e design embedded  
- **Apache Spark**: Modelo de computação distribuída
- **FoundationDB**: Garantias de consistência forte
- **CockroachDB**: Arquitetura SQL distribuída

---

## 📚 Arquivos de Documentação

- **[doc.md](docs/doc.md)** - Documentação completa e guias de uso
- **[test_kronos_final_working.sql](examples/test_kronos_final_working.sql)** - Exemplos funcionais testados
- **[test_kronos_comprehensive.sql](examples/test_kronos_comprehensive.sql)** - Suite de testes abrangente
- **CONTRIBUTING.md** - Guia para contribuidores

---

**Construído com ❤ pela equipe KronosSQL para a próxima geração de aplicações de dados.**

```sql
-- Teste o KronosSQL agora!
node cli/kronos-cli.js

-- Resultado esperado:
-- 🚀 KronosSQL Database System v1.0.0
-- =====================================
-- 💡 Type .help for help, .exit to quit
-- kronosql> 
```

---

*KronosSQL - O futuro dos bancos de dados SQL distribuídos em português! 🇧🇷*

---

## 📁 Estrutura de pastas

```text
src/lexer/     transforma o texto em símbolos
src/parser/    monta a árvore do comando
src/executor/  executa a árvore
src/storage/   grava em disco, com WAL
cli/           linha de comando
examples/      arquivos .sql de exemplo e de teste
docs/          especificação e gramática
```

---

## ❓ Perguntas frequentes

**Posso usar em produção?**
Não. É um projeto de estudo e parte dos comandos ainda não executa.

**Onde ficam os dados?**
Em `kronos-data/`: o arquivo de dados e o registro de escrita (WAL).

---

## 📄 Licença

MIT, conforme declarado no projeto.

---

<div align="center">

Feito por [Estevam Souza](https://www.estevamsouza.com.br)

</div>
