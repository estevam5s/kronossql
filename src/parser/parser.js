/**
 * KronosSQL Parser Implementation
 * Parses tokens into Abstract Syntax Tree (AST)
 */

const { TokenType } = require('../lexer/lexer');

// AST Node Types
class ASTNode {
    constructor(type) {
        this.type = type;
    }
}

class SelectStatement extends ASTNode {
    constructor(selectList, fromClause, whereClause = null, groupByClause = null, 
                havingClause = null, orderByClause = null, limitClause = null) {
        super('SELECT');
        this.selectList = selectList;
        this.fromClause = fromClause;
        this.whereClause = whereClause;
        this.groupByClause = groupByClause;
        this.havingClause = havingClause;
        this.orderByClause = orderByClause;
        this.limitClause = limitClause;
    }
}

class InsertStatement extends ASTNode {
    constructor(tableName, columns, values, onConflict = null) {
        super('INSERT');
        this.tableName = tableName;
        this.columns = columns;
        this.values = values;
        this.onConflict = onConflict;
    }
}

class UpdateStatement extends ASTNode {
    constructor(tableName, assignments, whereClause = null) {
        super('UPDATE');
        this.tableName = tableName;
        this.assignments = assignments;
        this.whereClause = whereClause;
    }
}

class DeleteStatement extends ASTNode {
    constructor(tableName, whereClause = null) {
        super('DELETE');
        this.tableName = tableName;
        this.whereClause = whereClause;
    }
}

class CreateTableStatement extends ASTNode {
    constructor(tableName, columns, options = {}) {
        super('CREATE_TABLE');
        this.tableName = tableName;
        this.columns = columns;
        this.options = options;
    }
}

class ColumnDefinition extends ASTNode {
    constructor(name, dataType, constraints = []) {
        super('COLUMN_DEFINITION');
        this.name = name;
        this.dataType = dataType;
        this.constraints = constraints;
    }
}

class Expression extends ASTNode {
    constructor(type) {
        super(type);
    }
}

class BinaryExpression extends Expression {
    constructor(left, operator, right) {
        super('BINARY_EXPRESSION');
        this.left = left;
        this.operator = operator;
        this.right = right;
    }
}

class UnaryExpression extends Expression {
    constructor(operator, operand) {
        super('UNARY_EXPRESSION');
        this.operator = operator;
        this.operand = operand;
    }
}

class LiteralExpression extends Expression {
    constructor(value, dataType) {
        super('LITERAL');
        this.value = value;
        this.dataType = dataType;
    }
}

class IdentifierExpression extends Expression {
    constructor(name) {
        super('IDENTIFIER');
        this.name = name;
    }
}

class FunctionCall extends Expression {
    constructor(functionName, arguments_) {
        super('FUNCTION_CALL');
        this.functionName = functionName;
        this.arguments = arguments_;
    }
}

class JsonExpression extends Expression {
    constructor(object, path, extractText = false) {
        super('JSON_EXPRESSION');
        this.object = object;
        this.path = path;
        this.extractText = extractText;
    }
}

class KronosParser {
    constructor(tokens) {
        this.tokens = tokens;
        this.position = 0;
        this.currentToken = this.tokens[0] || null;
    }

    error(message) {
        const token = this.currentToken;
        throw new Error(`Parse error at line ${token.line}, column ${token.column}: ${message}`);
    }

    advance() {
        this.position++;
        if (this.position < this.tokens.length) {
            this.currentToken = this.tokens[this.position];
        } else {
            this.currentToken = null;
        }
    }

    expect(tokenType, value = null) {
        if (!this.currentToken || this.currentToken.type !== tokenType) {
            this.error(`Expected ${tokenType}, got ${this.currentToken?.type}`);
        }
        
        if (value !== null && this.currentToken.value !== value) {
            this.error(`Expected '${value}', got '${this.currentToken.value}'`);
        }
        
        const token = this.currentToken;
        this.advance();
        return token;
    }

    match(tokenType, value = null) {
        if (!this.currentToken) return false;
        if (this.currentToken.type !== tokenType) return false;
        if (value !== null && this.currentToken.value !== value) return false;
        return true;
    }

    consumeIf(tokenType, value = null) {
        if (this.match(tokenType, value)) {
            const token = this.currentToken;
            this.advance();
            return token;
        }
        return null;
    }

    parseStatement() {
        if (!this.currentToken || this.currentToken.type === TokenType.EOF) {
            return null;
        }

        if (this.match(TokenType.KEYWORD)) {
            switch (this.currentToken.value) {
                case 'SELECT':
                    return this.parseSelectStatement();
                case 'INSERT':
                    return this.parseInsertStatement();
                case 'UPDATE':
                    return this.parseUpdateStatement();
                case 'DELETE':
                    return this.parseDeleteStatement();
                case 'CREATE':
                    return this.parseCreateStatement();
                case 'DROP':
                    return this.parseDropStatement();
                case 'ALTER':
                    return this.parseAlterStatement();
                case 'BEGIN':
                case 'COMMIT':
                case 'ROLLBACK':
                    return this.parseTransactionStatement();
                default:
                    this.error(`Unexpected keyword: ${this.currentToken.value}`);
            }
        }

        this.error(`Unexpected token: ${this.currentToken.value}`);
    }

    parseSelectStatement() {
        this.expect(TokenType.KEYWORD, 'SELECT');
        
        // Handle DISTINCT
        const distinct = this.consumeIf(TokenType.KEYWORD, 'DISTINCT') !== null;
        
        // Parse SELECT list
        const selectList = this.parseSelectList();
        
        // Parse FROM clause
        this.expect(TokenType.KEYWORD, 'FROM');
        const fromClause = this.parseTableReference();
        
        // Parse optional clauses
        let whereClause = null;
        let groupByClause = null;
        let havingClause = null;
        let orderByClause = null;
        let limitClause = null;
        
        if (this.match(TokenType.KEYWORD, 'WHERE')) {
            this.advance();
            whereClause = this.parseExpression();
        }
        
        if (this.match(TokenType.KEYWORD, 'GROUP')) {
            this.advance();
            this.expect(TokenType.KEYWORD, 'BY');
            groupByClause = this.parseExpressionList();
        }
        
        if (this.match(TokenType.KEYWORD, 'HAVING')) {
            this.advance();
            havingClause = this.parseExpression();
        }
        
        if (this.match(TokenType.KEYWORD, 'ORDER')) {
            this.advance();
            this.expect(TokenType.KEYWORD, 'BY');
            orderByClause = this.parseOrderByList();
        }
        
        if (this.match(TokenType.KEYWORD, 'LIMIT')) {
            this.advance();
            const limit = this.expect(TokenType.NUMBER);
            let offset = null;
            if (this.match(TokenType.KEYWORD, 'OFFSET')) {
                this.advance();
                offset = this.expect(TokenType.NUMBER);
            }
            limitClause = { limit: limit.value, offset: offset?.value };
        }
        
        const stmt = new SelectStatement(selectList, fromClause, whereClause, 
                                       groupByClause, havingClause, orderByClause, limitClause);
        stmt.distinct = distinct;
        return stmt;
    }

    parseSelectList() {
        const items = [];
        
        do {
            if (this.match(TokenType.MULTIPLY)) {
                this.advance();
                items.push(new IdentifierExpression('*'));
            } else {
                const expr = this.parseExpression();
                let alias = null;
                
                if (this.match(TokenType.KEYWORD, 'AS')) {
                    this.advance();
                    alias = this.expect(TokenType.IDENTIFIER).value;
                } else if (this.match(TokenType.IDENTIFIER)) {
                    alias = this.currentToken.value;
                    this.advance();
                }
                
                items.push({ expression: expr, alias });
            }
        } while (this.consumeIf(TokenType.COMMA));
        
        return items;
    }

    parseInsertStatement() {
        this.expect(TokenType.KEYWORD, 'INSERT');
        this.expect(TokenType.KEYWORD, 'INTO');
        
        const tableName = this.expect(TokenType.IDENTIFIER).value;
        
        // Parse optional column list
        let columns = null;
        if (this.match(TokenType.LEFT_PAREN)) {
            this.advance();
            columns = [];
            do {
                columns.push(this.expect(TokenType.IDENTIFIER).value);
            } while (this.consumeIf(TokenType.COMMA));
            this.expect(TokenType.RIGHT_PAREN);
        }
        
        // Parse VALUES
        this.expect(TokenType.KEYWORD, 'VALUES');
        const values = [];
        
        do {
            this.expect(TokenType.LEFT_PAREN);
            const rowValues = [];
            do {
                rowValues.push(this.parseExpression());
            } while (this.consumeIf(TokenType.COMMA));
            this.expect(TokenType.RIGHT_PAREN);
            values.push(rowValues);
        } while (this.consumeIf(TokenType.COMMA));
        
        return new InsertStatement(tableName, columns, values);
    }

    parseCreateStatement() {
        this.expect(TokenType.KEYWORD, 'CREATE');
        
        if (this.match(TokenType.KEYWORD, 'TABLE')) {
            return this.parseCreateTableStatement();
        } else if (this.match(TokenType.KEYWORD, 'INDEX')) {
            return this.parseCreateIndexStatement();
        } else if (this.match(TokenType.KEYWORD, 'VIEW')) {
            return this.parseCreateViewStatement();
        }
        
        this.error('Expected TABLE, INDEX, or VIEW after CREATE');
    }

    parseCreateTableStatement() {
        this.expect(TokenType.KEYWORD, 'TABLE');
        const tableName = this.expect(TokenType.IDENTIFIER).value;
        
        this.expect(TokenType.LEFT_PAREN);
        const columns = [];
        
        do {
            columns.push(this.parseColumnDefinition());
        } while (this.consumeIf(TokenType.COMMA));
        
        this.expect(TokenType.RIGHT_PAREN);
        
        // Parse table options
        const options = this.parseTableOptions();
        
        return new CreateTableStatement(tableName, columns, options);
    }

    parseColumnDefinition() {
        const name = this.expect(TokenType.IDENTIFIER).value;
        const dataType = this.parseDataType();
        const constraints = [];
        
        // Parse column constraints
        while (this.match(TokenType.KEYWORD)) {
            const constraint = this.parseColumnConstraint();
            if (constraint) constraints.push(constraint);
            else break;
        }
        
        return new ColumnDefinition(name, dataType, constraints);
    }

    parseDataType() {
        const typeName = this.expect(TokenType.KEYWORD).value;
        let size = null;
        let precision = null;
        let scale = null;
        
        if (this.match(TokenType.LEFT_PAREN)) {
            this.advance();
            precision = this.expect(TokenType.NUMBER).value;
            
            if (this.consumeIf(TokenType.COMMA)) {
                scale = this.expect(TokenType.NUMBER).value;
            }
            
            this.expect(TokenType.RIGHT_PAREN);
        }
        
        return { name: typeName, precision, scale };
    }

    parseColumnConstraint() {
        if (this.match(TokenType.KEYWORD, 'PRIMARY')) {
            this.advance();
            this.expect(TokenType.KEYWORD, 'KEY');
            return { type: 'PRIMARY_KEY' };
        }
        
        if (this.match(TokenType.KEYWORD, 'NOT')) {
            this.advance();
            if (this.match(TokenType.KEYWORD, 'NULL')) {
                this.advance();
                return { type: 'NOT_NULL' };
            }
            this.error('Expected NULL after NOT');
        }
        
        if (this.match(TokenType.KEYWORD, 'NULL')) {
            this.advance();
            return { type: 'NULL' };
        }
        
        if (this.match(TokenType.KEYWORD, 'UNIQUE')) {
            this.advance();
            return { type: 'UNIQUE' };
        }
        
        if (this.match(TokenType.KEYWORD, 'DEFAULT')) {
            this.advance();
            const value = this.parseExpression();
            return { type: 'DEFAULT', value };
        }
        
        if (this.match(TokenType.KEYWORD, 'CHECK')) {
            this.advance();
            this.expect(TokenType.LEFT_PAREN);
            const condition = this.parseExpression();
            this.expect(TokenType.RIGHT_PAREN);
            return { type: 'CHECK', condition };
        }
        
        if (this.match(TokenType.KEYWORD, 'FOREIGN')) {
            this.advance();
            this.expect(TokenType.KEYWORD, 'KEY');
            this.expect(TokenType.LEFT_PAREN);
            const columns = [this.expect(TokenType.IDENTIFIER).value];
            this.expect(TokenType.RIGHT_PAREN);
            this.expect(TokenType.KEYWORD, 'REFERENCES');
            const refTable = this.expect(TokenType.IDENTIFIER).value;
            this.expect(TokenType.LEFT_PAREN);
            const refColumns = [this.expect(TokenType.IDENTIFIER).value];
            this.expect(TokenType.RIGHT_PAREN);
            return { type: 'FOREIGN_KEY', columns, refTable, refColumns };
        }
        
        if (this.match(TokenType.KEYWORD, 'AUTO_INCREMENT') || this.match(TokenType.KEYWORD, 'SERIAL')) {
            this.advance();
            return { type: 'AUTO_INCREMENT' };
        }
        
        return null;
    }

    parseTableReference() {
        const tableName = this.expect(TokenType.IDENTIFIER).value;
        let alias = null;
        
        if (this.match(TokenType.KEYWORD, 'AS')) {
            this.advance();
            alias = this.expect(TokenType.IDENTIFIER).value;
        } else if (this.match(TokenType.IDENTIFIER)) {
            alias = this.currentToken.value;
            this.advance();
        }
        
        return { tableName, alias };
    }

    parseTableOptions() {
        const options = {};
        
        while (this.match(TokenType.KEYWORD)) {
            if (this.match(TokenType.KEYWORD, 'TTL_SECONDS')) {
                this.advance();
                this.expect(TokenType.EQUAL);
                options.ttlSeconds = this.expect(TokenType.NUMBER).value;
            } else if (this.match(TokenType.KEYWORD, 'SHARD_KEY')) {
                this.advance();
                this.expect(TokenType.LEFT_PAREN);
                options.shardKey = this.expect(TokenType.IDENTIFIER).value;
                this.expect(TokenType.RIGHT_PAREN);
            } else if (this.match(TokenType.KEYWORD, 'PARTITION_BY')) {
                this.advance();
                if (this.match(TokenType.KEYWORD, 'HASH')) {
                    this.advance();
                    this.expect(TokenType.LEFT_PAREN);
                    options.partitionBy = {
                        type: 'HASH',
                        column: this.expect(TokenType.IDENTIFIER).value
                    };
                    this.expect(TokenType.RIGHT_PAREN);
                }
            } else if (this.match(TokenType.KEYWORD, 'STORAGE_ENGINE')) {
                this.advance();
                options.storageEngine = this.expect(TokenType.KEYWORD).value;
            } else {
                break;
            }
        }
        
        return options;
    }

    parseExpression() {
        return this.parseOrExpression();
    }

    parseOrExpression() {
        let expr = this.parseAndExpression();
        
        while (this.match(TokenType.KEYWORD, 'OR')) {
            const operator = this.currentToken.value;
            this.advance();
            const right = this.parseAndExpression();
            expr = new BinaryExpression(expr, operator, right);
        }
        
        return expr;
    }

    parseAndExpression() {
        let expr = this.parseNotExpression();
        
        while (this.match(TokenType.KEYWORD, 'AND')) {
            const operator = this.currentToken.value;
            this.advance();
            const right = this.parseNotExpression();
            expr = new BinaryExpression(expr, operator, right);
        }
        
        return expr;
    }

    parseNotExpression() {
        if (this.match(TokenType.KEYWORD, 'NOT')) {
            const operator = this.currentToken.value;
            this.advance();
            const operand = this.parseComparisonExpression();
            return new UnaryExpression(operator, operand);
        }
        
        return this.parseComparisonExpression();
    }

    parseComparisonExpression() {
        let expr = this.parseAdditiveExpression();
        
        while (this.match(TokenType.EQUAL) || this.match(TokenType.NOT_EQUAL) ||
               this.match(TokenType.LESS_THAN) || this.match(TokenType.LESS_EQUAL) ||
               this.match(TokenType.GREATER_THAN) || this.match(TokenType.GREATER_EQUAL) ||
               this.match(TokenType.KEYWORD, 'LIKE') || this.match(TokenType.KEYWORD, 'IN') ||
               this.match(TokenType.KEYWORD, 'BETWEEN')) {
            
            const operator = this.currentToken.value;
            this.advance();
            const right = this.parseAdditiveExpression();
            expr = new BinaryExpression(expr, operator, right);
        }
        
        return expr;
    }

    parseAdditiveExpression() {
        let expr = this.parseMultiplicativeExpression();
        
        while (this.match(TokenType.PLUS) || this.match(TokenType.MINUS)) {
            const operator = this.currentToken.value;
            this.advance();
            const right = this.parseMultiplicativeExpression();
            expr = new BinaryExpression(expr, operator, right);
        }
        
        return expr;
    }

    parseMultiplicativeExpression() {
        let expr = this.parseUnaryExpression();
        
        while (this.match(TokenType.MULTIPLY) || this.match(TokenType.DIVIDE) || 
               this.match(TokenType.MODULO)) {
            const operator = this.currentToken.value;
            this.advance();
            const right = this.parseUnaryExpression();
            expr = new BinaryExpression(expr, operator, right);
        }
        
        return expr;
    }

    parseUnaryExpression() {
        if (this.match(TokenType.PLUS) || this.match(TokenType.MINUS)) {
            const operator = this.currentToken.value;
            this.advance();
            const operand = this.parsePrimaryExpression();
            return new UnaryExpression(operator, operand);
        }
        
        return this.parsePrimaryExpression();
    }

    parsePrimaryExpression() {
        // Literals
        if (this.match(TokenType.NUMBER)) {
            const value = this.currentToken.value;
            this.advance();
            return new LiteralExpression(value, 'NUMBER');
        }
        
        if (this.match(TokenType.STRING)) {
            const value = this.currentToken.value;
            this.advance();
            return new LiteralExpression(value, 'STRING');
        }
        
        // NULL literal
        if (this.match(TokenType.KEYWORD, 'NULL')) {
            this.advance();
            return new LiteralExpression(null, 'NULL');
        }
        
        // Boolean literals
        if (this.match(TokenType.KEYWORD, 'TRUE') || this.match(TokenType.KEYWORD, 'FALSE')) {
            const value = this.currentToken.value === 'TRUE';
            this.advance();
            return new LiteralExpression(value, 'BOOLEAN');
        }
        
        // Parenthesized expression
        if (this.match(TokenType.LEFT_PAREN)) {
            this.advance();
            const expr = this.parseExpression();
            this.expect(TokenType.RIGHT_PAREN);
            return expr;
        }
        
        // Identifier or function call
        if (this.match(TokenType.IDENTIFIER)) {
            const name = this.currentToken.value;
            this.advance();
            
            // Function call
            if (this.match(TokenType.LEFT_PAREN)) {
                this.advance();
                const args = [];
                
                if (!this.match(TokenType.RIGHT_PAREN)) {
                    do {
                        args.push(this.parseExpression());
                    } while (this.consumeIf(TokenType.COMMA));
                }
                
                this.expect(TokenType.RIGHT_PAREN);
                return new FunctionCall(name, args);
            }
            
            // JSON expression
            if (this.match(TokenType.JSON_EXTRACT) || this.match(TokenType.JSON_EXTRACT_TEXT)) {
                const isTextExtract = this.match(TokenType.JSON_EXTRACT_TEXT);
                this.advance();
                const path = this.parseExpression();
                return new JsonExpression(new IdentifierExpression(name), path, isTextExtract);
            }
            
            // Simple identifier
            return new IdentifierExpression(name);
        }
        
        this.error(`Unexpected token in expression: ${this.currentToken?.value}`);
    }

    parse() {
        const statements = [];
        
        while (this.currentToken && this.currentToken.type !== TokenType.EOF) {
            const stmt = this.parseStatement();
            if (stmt) statements.push(stmt);
            
            // Consume optional semicolon
            this.consumeIf(TokenType.SEMICOLON);
        }
        
        return statements;
    }
}

module.exports = { 
    KronosParser, 
    ASTNode, SelectStatement, InsertStatement, UpdateStatement, DeleteStatement,
    CreateTableStatement, ColumnDefinition, Expression, BinaryExpression, 
    UnaryExpression, LiteralExpression, IdentifierExpression, FunctionCall, JsonExpression
};
