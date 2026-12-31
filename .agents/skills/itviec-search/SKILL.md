---
name: itviec-search
version: 1.0.0
description: >
  Search IT and software engineering job postings in Vietnam on ITviec (itviec.com) —
  Vietnam's leading IT job board (Hanoi, Ho Chi Minh City, Da Nang, and Others).
  Trigger phrases: itviec, tìm việc IT, việc làm IT Việt Nam, IT jobs Vietnam,
  tuyển dụng IT, tìm job IT, việc làm lập trình, việc làm AI, software engineer Vietnam.
context: fork
allowed-tools: Bash(bun run .agents/skills/itviec-search/cli/src/cli.ts *)
---

# ITviec Search Skill

Searches public IT/Tech job listings on [ITviec](https://itviec.com) (server-rendered
search HTML + Schema.org `JobPosting` JSON-LD detail pages) — no authentication required,
zero runtime dependencies.

> **Vietnam IP note:** ITviec sits behind Cloudflare GeoIP filtering, which may block
> requests originating outside Vietnam (HTTP 403). Live queries work reliably from a
> Vietnam IP; all unit and contract tests in `cli/tests/` run 100% offline against local
> fixtures.

## Personal use only

This CLI reads public job pages from ITviec (`robots.txt` permits `/`, disallowing only
`/subscriptions/new`). Keep request volume low, do not use for commercial scraping or
bulk harvesting, and respect ITviec's Terms of Service.

## Commands

### Search job listings

```bash
bun run .agents/skills/itviec-search/cli/src/cli.ts search --query "<term>" [flags]
```

Query syntax: query is slugified into the URL path (`/it-jobs/<keyword-slug>`); quotes are stripped and `OR` is not supported. Pass one plain bare term per call.

Flags:
- `--query <text>` / `-q <text>` — Search skill or role keyword (optional if `--location` is provided).
- `--location <city>` / `-l <city>` — City filter: `"Ha Noi"` (`ha-noi`), `"Ho Chi Minh"` (`ho-chi-minh-hcm`), `"Da Nang"` (`da-nang`), `"Others"` (`others`), or `"Vietnam"` (nationwide).
- `--jobage <days>` — Client-side filter keeping postings published within `<days>` days (positive integer, derived from card relative age text).
- `--page <n>` — 1-indexed page number (default `1`, 20 cards per page).
- `--limit <n>` / `-n <n>` — Cap total returned results (positive integer, default `20`).
- `--format json|table|plain` — Output format (default `json`).

### Fetch full job detail

```bash
bun run .agents/skills/itviec-search/cli/src/cli.ts detail <slug|itviec-url> [--format json|plain]
```

Accepts an ITviec job slug or `https://itviec.com/it-jobs/<slug>` URL. Non-ITviec URLs
are rejected with exit code `1` (`BAD_ID`).

## Usage examples

```bash
# Python jobs nationwide
bun run .agents/skills/itviec-search/cli/src/cli.ts search -q "Python" --jobage 14 --format table

# Data Engineer jobs in Hanoi
bun run .agents/skills/itviec-search/cli/src/cli.ts search -q "Data Engineer" -l "Ha Noi" --limit 10 --format json

# AI Engineer jobs in Ho Chi Minh City
bun run .agents/skills/itviec-search/cli/src/cli.ts search -q "AI Engineer" -l "Ho Chi Minh" --format table

# Backend jobs in Da Nang
bun run .agents/skills/itviec-search/cli/src/cli.ts search -q "Backend" -l "Da Nang" --format table

# Full posting details (from Schema.org JobPosting JSON-LD)
bun run .agents/skills/itviec-search/cli/src/cli.ts detail technical-lead-fincrime-python-java-aws-gotymex-0631 --format plain
```

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default — `/scrape` and `/rank` pipelines (`{ meta, results }` for search, object for detail) |
| `table` | Quick human-readable terminal review |
| `plain` | Reading a single posting's full description (`detail`), piping into `tools/posting_guard.py` |

Errors are written to **stderr** as `{ "error": "...", "code": "..." }` with exit code `1`.

## Notes

- ITviec displays salary on search cards only when logged in (`Sign in to view salary`), so `salary` on search results is `null` unless present publicly in the detail `baseSalary` JSON-LD.
- Unknown search slugs return HTTP 404 on ITviec, which this CLI normalizes to an empty `results: []` array rather than crashing.
- ITviec's city filter supports Hanoi, Ho Chi Minh City, Da Nang, and Others; for other provinces use `vietnamworks-search` or omit `--location`.
