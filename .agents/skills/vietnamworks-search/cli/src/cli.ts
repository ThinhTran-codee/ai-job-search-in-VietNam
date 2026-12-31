#!/usr/bin/env bun
import { runDetail } from "./commands/detail.ts"
import { runSearch } from "./commands/search.ts"
import { writeError } from "./helpers.ts"

const HELP = `Usage:
  vietnamworks-search search [flags]
  vietnamworks-search detail <jobId|url> [--format json|plain]

Search flags:
  -q, --query <text>      Search keyword (optional if --location is set)
  -l, --location <city>   City/province name(s), comma-separated (e.g. "Ha Noi,Ho Chi Minh")
  --jobage <days>         Keep postings published within <days> days (positive integer)
  --page <n>              1-indexed page number (default: 1)
  --limit <n>             Max results to return (default: 20)
  --format <fmt>          json | table | plain (default: json)
  -h, --help              Show help`

function parsePositiveInt(raw: string | undefined, flag: string): number | null {
  if (!raw || !/^[1-9]\d*$/.test(raw.trim())) {
    writeError(`${flag} must be a positive integer`, "BAD_ARG")
    return null
  }
  return Number(raw.trim())
}

function nextValue(argv: string[], index: number, flag: string): string | null {
  const val = argv[index + 1]
  if (val === undefined || val.startsWith("-") || val.trim() === "") {
    writeError(`${flag} requires a non-empty value`, "BAD_ARG")
    return null
  }
  return val
}

async function main(): Promise<number> {
  const argv = process.argv.slice(2)
  if (argv.length === 0 || argv.includes("-h") || argv.includes("--help")) {
    console.log(HELP)
    return 0
  }

  const cmd = argv[0]
  const rest = argv.slice(1)

  if (cmd === "search") {
    let query = ""
    let hasQuery = false
    let location: string | undefined
    let jobage: number | undefined
    let page = 1
    let limit = 20
    let format: "json" | "table" | "plain" = "json"

    for (let i = 0; i < rest.length; i++) {
      const arg = rest[i]
      if (arg === "-q" || arg === "--query") {
        const val = nextValue(rest, i, arg)
        if (val === null) return 1
        query = val.trim()
        hasQuery = true
        i++
      } else if (arg === "-l" || arg === "--location") {
        const val = nextValue(rest, i, arg)
        if (val === null) return 1
        location = val.trim()
        i++
      } else if (arg === "--jobage") {
        const n = parsePositiveInt(rest[i + 1], arg)
        if (n === null) return 1
        jobage = n
        i++
      } else if (arg === "--page") {
        const n = parsePositiveInt(rest[i + 1], arg)
        if (n === null) return 1
        page = n
        i++
      } else if (arg === "--limit" || arg === "-n") {
        const n = parsePositiveInt(rest[i + 1], arg)
        if (n === null) return 1
        limit = n
        i++
      } else if (arg === "--format") {
        const val = rest[i + 1]
        if (val !== "json" && val !== "table" && val !== "plain") {
          writeError(`Unsupported --format: ${val ?? "(missing)"}. Expected json, table, or plain.`, "BAD_ARG")
          return 1
        }
        format = val
        i++
      } else {
        writeError(`Unknown argument: ${arg}`, "BAD_ARG")
        return 1
      }
    }

    if (!hasQuery && !location) {
      writeError("Provide at least --query (-q) or --location (-l)", "NO_QUERY")
      return 1
    }

    return runSearch({ query, location, jobage, page, limit, format })
  }

  if (cmd === "detail") {
    let target = ""
    let format: "json" | "plain" = "json"

    for (let i = 0; i < rest.length; i++) {
      const arg = rest[i]
      if (arg === "--format") {
        const val = rest[i + 1]
        if (val !== "json" && val !== "plain") {
          writeError(`Unsupported --format: ${val ?? "(missing)"}. Expected json or plain.`, "BAD_ARG")
          return 1
        }
        format = val
        i++
      } else if (arg.startsWith("-")) {
        writeError(`Unknown argument: ${arg}`, "BAD_ARG")
        return 1
      } else if (!target) {
        target = arg
      } else {
        writeError(`Unexpected argument: ${arg}`, "BAD_ARG")
        return 1
      }
    }

    if (!target) {
      writeError("detail requires a job ID or VietnamWorks URL", "MISSING_ID")
      return 1
    }

    return runDetail({ target, format })
  }

  writeError(`Unknown command: ${cmd}`, "UNKNOWN_COMMAND")
  return 1
}

process.exit(await main())
