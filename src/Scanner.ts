import { Token, type Literal } from "./Token.js";
import { TokenType } from "./TokenType.js";
import { Lox } from "./index.js";

export class Scanner {
    private static readonly singleChar = new Map<string, TokenType>([
        [",", TokenType.COMMA],
        [".", TokenType.DOT],
        ["-", TokenType.MINUS],
        ["+", TokenType.PLUS],
        [";", TokenType.SEMICOLON],
        ["*", TokenType.STAR],
        ["{", TokenType.LEFT_BRACE],
        ["}", TokenType.RIGHT_BRACE],
        ["(", TokenType.LEFT_PAREN],
        [")", TokenType.RIGHT_PAREN],
    ]);

    private static readonly keywords = new Map<string, TokenType>([
        ["class", TokenType.CLASS],
        ["var", TokenType.VAR],
        ["func", TokenType.FUNC],
        ["super", TokenType.SUPER],
        ["this", TokenType.THIS],
        ["return", TokenType.RETURN],
        ["print", TokenType.PRINT],
        ["for", TokenType.FOR],
        ["while", TokenType.WHILE],
        ["if", TokenType.IF],
        ["else", TokenType.ELSE],
        ["and", TokenType.AND],
        ["or", TokenType.OR],
        ["false", TokenType.FALSE],
        ["true", TokenType.TRUE],
        ["nil", TokenType.NIL],
    ]);

    private readonly source: string;
    private readonly tokens: Token[] = [];
    private start: number = 0;
    private current: number = 0;
    private line: number = 1;

    constructor(source: string) {
        this.source = source;
    }

    public scanTokens(): Token[] {
        while (!this.isAtEnd()) {
            this.start = this.current;
            this.scanToken();
        }

        this.tokens.push(new Token(TokenType.EOF, "", null, this.line));
        return this.tokens;
    }

    private scanToken(): void {
        const char = this.move();

        // Single-character 
        const singleCharType = Scanner.singleChar.get(char);
        if (singleCharType !== undefined) {
            this.addToken(singleCharType);
            return;
        }

        switch (char) {
            // Two-character operators
            case "=":
                this.addToken(this.match("=") ? TokenType.DOUBLE_EQUAL : TokenType.EQUAL);
                break;
            case "!":
                this.addToken(this.match("=") ? TokenType.BANG_EQUAL : TokenType.BANG);
                break;
            case ">":
                this.addToken(this.match("=") ? TokenType.GREATER_EQUAL : TokenType.GREATER);
                break;
            case "<":
                this.addToken(this.match("=") ? TokenType.LESS_EQUAL : TokenType.LESS);
                break;

            // Slash, single-line comment and multi-line comment
            case "/":
                if (this.match("/")) {
                    while (!this.isAtEnd() && this.peek() !== "\n") {
                        this.move();
                    }
                } else if (this.match("*")) {
                    this.blockComment();
                } else {
                    this.addToken(TokenType.SLASH);
                }
                break;

            // Whitespace
            case " ":
            case "\r":
            case "\t":
                break;
            case "\n":
                this.line++;
                break;

            // Literals
            case '"':
                this.scanString();
                break;

            default:
                if (this.isDigit(char)) {
                    this.scanNumber();
                } else if (this.isAlpha(char)) {
                    this.scanIdentifier();
                } else {
                    Lox.reportError(this.line, `"${char}"`, "Unexpected character");
                }
                break;
        }
    }

    private scanString(): void {
        while (!this.isAtEnd() && this.peek() !== '"') {
            if (this.peek() === "\n") this.line++;
            this.move();
        }

        if (this.isAtEnd()) {
            Lox.reportError(this.line, "", "Unterminated string");
            return;
        }

        // Consume the closing '"'
        this.move();

        const value = this.source.substring(this.start + 1, this.current - 1);
        this.addToken(TokenType.STRING, value);
    }

    private scanNumber(): void {
        while (this.isDigit(this.peek())) {
            this.move();
        }

        // Fractional part
        if (this.peek() === "." && this.isDigit(this.peekNext())) {
            this.move(); // Consume '.'
            while (this.isDigit(this.peek())) {
                this.move();
            }
        }

        const value = Number(this.source.substring(this.start, this.current));
        this.addToken(TokenType.NUMBER, value);
    }

    private scanIdentifier(): void {
        while (this.isAlphaNumeric(this.peek())) {
            this.move();
        }

        const text = this.source.substring(this.start, this.current);
        const type = Scanner.keywords.get(text) ?? TokenType.IDENTIFIER;
        this.addToken(type);
    }

    private blockComment(): void {
        while (!this.isAtEnd()) {
            if (this.peek() === "*" && this.peekNext() === "/")break;
                if (this.peek() === "\n") this.line++;
                this.move();
            }

        if (this.isAtEnd()) {
            Lox.reportError(this.line, "", "Unterminated block comment");
        } else {
            // consume the closing "*/"
            this.move();
            this.move();
        }
    }

    // -- helpers --

    private move(): string {
        return this.source.charAt(this.current++);
    }

    private match(expected: string): boolean {
        if (this.isAtEnd() || this.source.charAt(this.current) !== expected) {
            return false;
        }
        this.current++;
        return true;
    }

    private peek(): string {
        if (this.isAtEnd()) return "";
        return this.source.charAt(this.current);
    }

    private peekNext(): string {
        if (this.current + 1 >= this.source.length) return "";
        return this.source.charAt(this.current + 1);
    }

    private isAtEnd(): boolean {
        return this.current >= this.source.length;
    }

    private isAlpha(char: string): boolean {
        return (char >= "a" && char <= "z") || (char >= "A" && char <= "Z") || char === "_";
    }

    private isDigit(char: string): boolean {
        return char >= "0" && char <= "9";
    }

    private isAlphaNumeric(char: string): boolean {
        return this.isDigit(char) || this.isAlpha(char);
    }

    private addToken(type: TokenType, literal: Literal = null): void {
        const lexeme = this.source.substring(this.start, this.current);
        this.tokens.push(new Token(type, lexeme, literal, this.line));
    }
}

