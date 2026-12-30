import * as fs from "fs";
import * as readline from "readline";
import { Token } from "./Token.js"
import { Scanner } from "./Scanner.js"

export class Lox {
    static hasError: boolean = false

    public static main(args: string[]): void{
        if(args.length > 1){
            console.log("Usage: tlox [script]")
            process.exit(64)
        }else if(args.length == 1){
            this.runFile(args[0]!)
        }else{
            this.runPrompt()
        }
    }

    private static runFile(path: string): void{
        const content: string = fs.readFileSync(path, "utf-8");
        this.run(content)
        if(this.hasError){
            process.exit(65)
        }
    }

    private static runPrompt(): void{
        const rl = readline.createInterface(
            {input: process.stdin, output: process.stdout, prompt: "> "}
        )

        rl.prompt()

        rl.on("line", (line) => {
            this.run(line)
            if(this.hasError){
                this.hasError = false
            }
            rl.prompt()
        })
        
        rl.on("close", () => {
            process.exit(0)
        })
    }

    private static run(source: string): void{
        const scanner = new Scanner(source)
        const tokens: Token[] = scanner.scanTokens()
        for(const token of tokens){
            console.log(token.toString())
        }
    }

    public static reportError(line: number, where: string, message: string): void{
        console.error(`At line ${line} Error${where ? " " + where : ""}: ${message}.`)
        this.hasError = true
    }
}

Lox.main(process.argv.slice(2))


