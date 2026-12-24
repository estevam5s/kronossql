/**
 * KronosSQL Query Executor
 * Executes parsed SQL statements against storage engine
 */

const { StorageEngine } = require('../storage/storage');

class ExecutionContext {
    constructor(storageEngine) {
        this.storageEngine = storageEngine;
        this.tables = new Map();
        this.currentTransaction = null;
        this.statistics = {
            queriesExecuted: 0,
            rowsRead: 0,
            rowsModified: 0
        };
    }

    createTable(tableName, columns, options = {}) {
        const tableInfo = {
            name: tableName,
            columns: columns,
            options: options,
            tableId: this.tables.size
        };
        
        this.tables.set(tableName, tableInfo);
        console.log(`Created table '${tableName}' with ${columns.length} columns`);
        return tableInfo;
    }

    getTable(tableName) {
        const table = this.tables.get(tableName);
        if (!table) {
            throw new Error(`Table '${tableName}' does not exist`);
        }
        return table;
    }
}

class QueryExecutor {
    constructor(storageEngine) {
        this.storageEngine = storageEngine;
        this.context = new ExecutionContext(storageEngine);
    }

    execute(statement) {
        this.context.statistics.queriesExecuted++;
        
        switch (statement.type) {
            case 'SELECT':
                return this.executeSelect(statement);
            case 'INSERT':
                return this.executeInsert(statement);
            case 'UPDATE':
                return this.executeUpdate(statement);
            case 'DELETE':
                return this.executeDelete(statement);
            case 'CREATE_TABLE':
                return this.executeCreateTable(statement);
            default:
                throw new Error(`Unsupported statement type: ${statement.type}`);
        }
    }

    executeSelect(statement) {
        console.log('Executing SELECT statement');
        
        // Get table from FROM clause
        const tableName = statement.fromClause.name;
        const table = this.context.getTable(tableName);
        
        // Scan table (simplified - no indexes in PoC)
        const allRecords = this.storageEngine.scanTable(table.tableId);
        this.context.statistics.rowsRead += allRecords.length;
        
        // Apply WHERE clause
        let filteredRecords = allRecords;
        if (statement.whereClause) {
            filteredRecords = allRecords.filter(record => 
                this.evaluateExpression(statement.whereClause, record.data)
            );
        }
        
        // Project columns (SELECT list)
        const results = filteredRecords.map(record => {
            const projectedRow = {};
            
            for (const selectItem of statement.selectList) {
                if (selectItem.expression.type === 'IDENTIFIER' && selectItem.expression.name === '*') {
                    // SELECT *
                    Object.assign(projectedRow, record.data);
                } else {
                    // Evaluate expression
                    const value = this.evaluateExpression(selectItem.expression, record.data);
                    const columnName = selectItem.alias || this.getExpressionName(selectItem.expression);
                    projectedRow[columnName] = value;
                }
            }
            
            return projectedRow;
        });
        
        // Apply ORDER BY
        if (statement.orderByClause) {
            results.sort((a, b) => this.compareRows(a, b, statement.orderByClause));
        }
        
        // Apply LIMIT
        if (statement.limitClause) {
            const offset = statement.limitClause.offset || 0;
            const limit = statement.limitClause.limit;
            return results.slice(offset, offset + limit);
        }
        
        return results;
    }

    executeInsert(statement) {
        console.log('Executing INSERT statement');
        
        const table = this.context.getTable(statement.tableName);
        let insertedCount = 0;
        
        for (const rowValues of statement.values) {
            const record = {};
            
            // Map values to columns
            if (statement.columns) {
                // Explicit column list
                for (let i = 0; i < statement.columns.length; i++) {
                    const columnName = statement.columns[i];
                    const value = this.evaluateExpression(rowValues[i], {});
                    record[columnName] = value;
                }
            } else {
                // No column list - assume all columns in order
                for (let i = 0; i < table.columns.length; i++) {
                    const column = table.columns[i];
                    const value = i < rowValues.length ? 
                        this.evaluateExpression(rowValues[i], {}) : null;
                    record[column.name] = value;
                }
            }
            
            // Insert record
            this.storageEngine.insertRecord(table.tableId, record);
            insertedCount++;
        }
        
        this.context.statistics.rowsModified += insertedCount;
        return { insertedCount };
    }

    executeCreateTable(statement) {
        console.log(`Executing CREATE TABLE: ${statement.tableName}`);
        
        const tableInfo = this.context.createTable(
            statement.tableName, 
            statement.columns, 
            statement.options
        );
        
        return { created: true, tableInfo };
    }

    evaluateExpression(expression, record) {
        if (!expression) return null;
        
        switch (expression.type) {
            case 'LITERAL':
                return expression.value;
                
            case 'IDENTIFIER':
                if (expression.name === '*') return record;
                return record[expression.name];
                
            case 'BINARY_EXPRESSION':
                const left = this.evaluateExpression(expression.left, record);
                const right = this.evaluateExpression(expression.right, record);
                return this.evaluateBinaryOperation(left, expression.operator, right);
                
            case 'UNARY_EXPRESSION':
                const operand = this.evaluateExpression(expression.operand, record);
                return this.evaluateUnaryOperation(expression.operator, operand);
                
            case 'FUNCTION_CALL':
                return this.evaluateFunction(expression.functionName, expression.arguments, record);
                
            case 'JSON_EXPRESSION':
                const obj = this.evaluateExpression(expression.object, record);
                const path = this.evaluateExpression(expression.path, record);
                return this.extractJsonValue(obj, path, expression.extractText);
                
            default:
                throw new Error(`Unsupported expression type: ${expression.type}`);
        }
    }

    evaluateBinaryOperation(left, operator, right) {
        switch (operator) {
            case '+': return left + right;
            case '-': return left - right;
            case '*': return left * right;
            case '/': return left / right;
            case '%': return left % right;
            case '=': case '==': return left === right;
            case '!=': case '<>': return left !== right;
            case '<': return left < right;
            case '<=': return left <= right;
            case '>': return left > right;
            case '>=': return left >= right;
            case 'AND': return left && right;
            case 'OR': return left || right;
            case 'LIKE': return this.evaluateLike(left, right);
            default:
                throw new Error(`Unsupported binary operator: ${operator}`);
        }
    }

    evaluateUnaryOperation(operator, operand) {
        switch (operator) {
            case '+': return +operand;
            case '-': return -operand;
            case 'NOT': return !operand;
            default:
                throw new Error(`Unsupported unary operator: ${operator}`);
        }
    }

    evaluateFunction(functionName, args, record) {
        const evaluatedArgs = args.map(arg => this.evaluateExpression(arg, record));
        
        switch (functionName.toUpperCase()) {
            case 'COUNT':
                return evaluatedArgs.length > 0 ? 1 : 0; // Simplified
            case 'SUM':
                return evaluatedArgs.reduce((sum, val) => sum + (val || 0), 0);
            case 'AVG':
                return evaluatedArgs.reduce((sum, val) => sum + (val || 0), 0) / evaluatedArgs.length;
            case 'MIN':
                return Math.min(...evaluatedArgs.filter(v => v != null));
            case 'MAX':
                return Math.max(...evaluatedArgs.filter(v => v != null));
            case 'UPPER':
                return evaluatedArgs[0]?.toString().toUpperCase();
            case 'LOWER':
                return evaluatedArgs[0]?.toString().toLowerCase();
            case 'LENGTH':
                return evaluatedArgs[0]?.toString().length || 0;
            case 'NOW':
                return new Date();
            case 'UUID':
                return this.generateUUID();
            default:
                throw new Error(`Unknown function: ${functionName}`);
        }
    }

    extractJsonValue(obj, path, extractText) {
        if (typeof obj === 'string') {
            try {
                obj = JSON.parse(obj);
            } catch (error) {
                return null;
            }
        }
        
        // Simple path evaluation ($.key or key)
        const cleanPath = path.replace(/^\$\./, '');
        const value = obj[cleanPath];
        
        if (extractText && typeof value !== 'string') {
            return JSON.stringify(value);
        }
        
        return value;
    }

    evaluateLike(text, pattern) {
        if (text == null || pattern == null) return false;
        
        // Convert SQL LIKE pattern to regex
        const regexPattern = pattern
            .replace(/%/g, '.*')
            .replace(/_/g, '.');
            
        const regex = new RegExp(`^${regexPattern}$`, 'i');
        return regex.test(text.toString());
    }

    getExpressionName(expression) {
        if (expression.type === 'IDENTIFIER') {
            return expression.name;
        } else if (expression.type === 'FUNCTION_CALL') {
            return expression.functionName;
        } else {
            return 'expr';
        }
    }

    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    getStatistics() {
        return this.context.statistics;
    }
}

module.exports = { QueryExecutor, ExecutionContext };
