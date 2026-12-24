/**
 * KronosSQL Lexer Implementation
 * Tokenizes KronosSQL source code into tokens
 */

class Token {
    constructor(type, value, line = 1, column = 1) {
        this.type = type;
        this.value = value;
        this.line = line;
        this.column = column;
    }

    toString() {
        return `Token(${this.type}, '${this.value}', ${this.line}:${this.column})`;
    }
}

class TokenType {
    // Literals
    static NUMBER = 'NUMBER';
    static STRING = 'STRING';
    static IDENTIFIER = 'IDENTIFIER';
    static UUID = 'UUID';
    
    // Keywords (loaded from reserved-words.json)
    static KEYWORD = 'KEYWORD';
    
    // Operators
    static PLUS = 'PLUS';
    static MINUS = 'MINUS';
    static MULTIPLY = 'MULTIPLY';
    static DIVIDE = 'DIVIDE';
    static MODULO = 'MODULO';
    
    // Comparison
    static EQUAL = 'EQUAL';
    static NOT_EQUAL = 'NOT_EQUAL';
    static LESS_THAN = 'LESS_THAN';
    static LESS_EQUAL = 'LESS_EQUAL';
    static GREATER_THAN = 'GREATER_THAN';
    static GREATER_EQUAL = 'GREATER_EQUAL';
    
    // JSON operators
    static JSON_EXTRACT = 'JSON_EXTRACT';        // ->
    static JSON_EXTRACT_TEXT = 'JSON_EXTRACT_TEXT'; // ->>
    
    // Logical
    static AND = 'AND';
    static OR = 'OR';
    static NOT = 'NOT';
    
    // Punctuation
    static SEMICOLON = 'SEMICOLON';
    static COMMA = 'COMMA';
    static LEFT_PAREN = 'LEFT_PAREN';
    static RIGHT_PAREN = 'RIGHT_PAREN';
    static LEFT_BRACKET = 'LEFT_BRACKET';
    static RIGHT_BRACKET = 'RIGHT_BRACKET';
    static DOT = 'DOT';
    
    // Special
    static EOF = 'EOF';
    static WHITESPACE = 'WHITESPACE';
    static COMMENT = 'COMMENT';
    static NEWLINE = 'NEWLINE';
}

class KronosLexer {
    constructor(input, reservedWords = []) {
        this.input = input;
        this.position = 0;
        this.line = 1;
        this.column = 1;
        this.tokens = [];
        
        // Load reserved words
        this.reservedWords = new Set(
            reservedWords.map(word => word.toUpperCase())
        );
        
        this.operators = {
            '+': TokenType.PLUS,
            '-': TokenType.MINUS,
            '*': TokenType.MULTIPLY,
            '/': TokenType.DIVIDE,
            '%': TokenType.MODULO,
            '=': TokenType.EQUAL,
            '<': TokenType.LESS_THAN,
            '>': TokenType.GREATER_THAN,
            '(': TokenType.LEFT_PAREN,
            ')': TokenType.RIGHT_PAREN,
            '[': TokenType.LEFT_BRACKET,
            ']': TokenType.RIGHT_BRACKET,
            ',': TokenType.COMMA,
            ';': TokenType.SEMICOLON,
            '.': TokenType.DOT
        };
    }

    getCurrentChar() {
        if (this.position >= this.input.length) {
            return null;
        }
        return this.input[this.position];
    }

    peekChar(offset = 1) {
        const peekPos = this.position + offset;
        if (peekPos >= this.input.length) {
            return null;
        }
        return this.input[peekPos];
    }

    advance() {
        if (this.position < this.input.length && this.input[this.position] === '\n') {
            this.line++;
            this.column = 1;
        } else {
            this.column++;
        }
        this.position++;
    }

    skipWhitespace() {
        while (this.getCurrentChar() && /\s/.test(this.getCurrentChar())) {
            this.advance();
        }
    }

    readNumber() {
        let value = '';
        const startColumn = this.column;
        
        while (this.getCurrentChar() && /[0-9.]/.test(this.getCurrentChar())) {
            value += this.getCurrentChar();
            this.advance();
        }
        
        // Parse as float or int
        const numValue = value.includes('.') ? parseFloat(value) : parseInt(value);
        return new Token(TokenType.NUMBER, numValue, this.line, startColumn);
    }

    readString() {
        let value = '';
        const quote = this.getCurrentChar();
        const startColumn = this.column;
        
        this.advance(); // Skip opening quote
        
        while (this.getCurrentChar() && this.getCurrentChar() !== quote) {
            if (this.getCurrentChar() === '\\') {
                this.advance(); // Skip backslash
                const escaped = this.getCurrentChar();
                if (escaped) {
                    switch (escaped) {
                        case 'n': value += '\n'; break;
                        case 't': value += '\t'; break;
                        case 'r': value += '\r'; break;
                        case '\\': value += '\\'; break;
                        case '\'': value += '\''; break;
                        case '"': value += '"'; break;
                        default: value += escaped;
                    }
                    this.advance();
                }
            } else {
                value += this.getCurrentChar();
                this.advance();
            }
        }
        
        if (this.getCurrentChar() === quote) {
            this.advance(); // Skip closing quote
        } else {
            throw new Error(`Unterminated string at line ${this.line}, column ${startColumn}`);
        }
        
        return new Token(TokenType.STRING, value, this.line, startColumn);
    }

    readIdentifier() {
        let value = '';
        const startColumn = this.column;
        
        while (this.getCurrentChar() && /[a-zA-Z0-9_]/.test(this.getCurrentChar())) {
            value += this.getCurrentChar();
            this.advance();
        }
        
        const upperValue = value.toUpperCase();
        const tokenType = this.reservedWords.has(upperValue) ? TokenType.KEYWORD : TokenType.IDENTIFIER;
        
        return new Token(tokenType, upperValue, this.line, startColumn);
    }

    readComment() {
        let value = '';
        const startColumn = this.column;
        
        if (this.getCurrentChar() === '-' && this.peekChar() === '-') {
            // Single line comment
            this.advance(); // Skip first -
            this.advance(); // Skip second -
            
            while (this.getCurrentChar() && this.getCurrentChar() !== '\n') {
                value += this.getCurrentChar();
                this.advance();
            }
        } else if (this.getCurrentChar() === '/' && this.peekChar() === '*') {
            // Multi-line comment
            this.advance(); // Skip /
            this.advance(); // Skip *
            
            while (this.getCurrentChar()) {
                if (this.getCurrentChar() === '*' && this.peekChar() === '/') {
                    this.advance(); // Skip *
                    this.advance(); // Skip /
                    break;
                }
                value += this.getCurrentChar();
                this.advance();
            }
        }
        
        return new Token(TokenType.COMMENT, value, this.line, startColumn);
    }

    tokenize() {
        this.tokens = [];
        
        while (this.position < this.input.length) {
            const currentChar = this.getCurrentChar();
            
            if (!currentChar) break;
            
            // Skip whitespace
            if (/\s/.test(currentChar)) {
                this.skipWhitespace();
                continue;
            }
            
            // Comments
            if ((currentChar === '-' && this.peekChar() === '-') ||
                (currentChar === '/' && this.peekChar() === '*')) {
                const comment = this.readComment();
                // Skip comments in tokenization (could be kept for documentation)
                continue;
            }
            
            // Numbers
            if (/[0-9]/.test(currentChar)) {
                this.tokens.push(this.readNumber());
                continue;
            }
            
            // Strings
            if (currentChar === "'" || currentChar === '"') {
                this.tokens.push(this.readString());
                continue;
            }
            
            // JSON operators
            if (currentChar === '-' && this.peekChar() === '>') {
                const startColumn = this.column;
                this.advance(); // Skip -
                this.advance(); // Skip >
                
                if (this.getCurrentChar() === '>') {
                    this.advance(); // Skip second >
                    this.tokens.push(new Token(TokenType.JSON_EXTRACT_TEXT, '->>', this.line, startColumn));
                } else {
                    this.tokens.push(new Token(TokenType.JSON_EXTRACT, '->', this.line, startColumn));
                }
                continue;
            }
            
            // Multi-character operators
            if (currentChar === '<' || currentChar === '>' || currentChar === '!' || currentChar === '=') {
                const startColumn = this.column;
                let operator = currentChar;
                this.advance();
                
                if (this.getCurrentChar() === '=') {
                    operator += '=';
                    this.advance();
                }
                
                let tokenType;
                switch (operator) {
                    case '<=': tokenType = TokenType.LESS_EQUAL; break;
                    case '>=': tokenType = TokenType.GREATER_EQUAL; break;
                    case '!=': case '<>': tokenType = TokenType.NOT_EQUAL; break;
                    case '==': case '=': tokenType = TokenType.EQUAL; break;
                    case '<': tokenType = TokenType.LESS_THAN; break;
                    case '>': tokenType = TokenType.GREATER_THAN; break;
                    default:
                        throw new Error(`Unknown operator: ${operator} at line ${this.line}, column ${startColumn}`);
                }
                
                this.tokens.push(new Token(tokenType, operator, this.line, startColumn));
                continue;
            }
            
            // Single character operators
            if (this.operators.hasOwnProperty(currentChar)) {
                const startColumn = this.column;
                const tokenType = this.operators[currentChar];
                this.tokens.push(new Token(tokenType, currentChar, this.line, startColumn));
                this.advance();
                continue;
            }
            
            // Identifiers and keywords
            if (/[a-zA-Z_]/.test(currentChar)) {
                this.tokens.push(this.readIdentifier());
                continue;
            }
            
            // Unknown character
            throw new Error(`Unexpected character '${currentChar}' at line ${this.line}, column ${this.column}`);
        }
        
        this.tokens.push(new Token(TokenType.EOF, null, this.line, this.column));
        return this.tokens;
    }

    static fromFile(filename, reservedWords = []) {
        const fs = require('fs');
        const content = fs.readFileSync(filename, 'utf8');
        return new KronosLexer(content, reservedWords);
    }
}

module.exports = { KronosLexer, Token, TokenType };
