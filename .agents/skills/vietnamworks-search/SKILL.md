---
name: vietnamworks-search
version: 1.0.0
description: >
  Search job postings nationwide across Vietnam on VietnamWorks (vietnamworks.com) —
  covering IT/Tech and all major industries across 63 provinces/cities via its public
  search API. Trigger phrases: vietnamworks, tìm việc vietnamworks, việc làm Việt Nam,
  tìm việc làm, tuyển dụng Việt Nam, jobs in Vietnam, Vietnam jobs, tìm việc Hà Nội,
  tìm việc TP.HCM, tìm việc Đà Nẵng.
context: fork
allowed-tools: Bash(bun run .agents/skills/vietnamworks-search/cli/src/cli.ts *)
---

# VietnamWorks Search Skill

Searches public job listings on [VietnamWorks](https://www.vietnamworks.com) nationwide
across all 63+ provinces/cities in Vietnam (IT/Tech and general industries). Uses the
public search endpoint that powers VietnamWorks' search page — no authentication required,
zero runtime dependencies.

## Personal use only

This CLI queries VietnamWorks' public job-search endpoint for personal job hunting.
Keep request volume low, do not use for commercial scraping or bulk harvesting, and
respect VietnamWorks' Terms of Service.

## Commands

### Search job listings

```bash
bun run .agents/skills/vietnamworks-search/cli/src/cli.ts search --query "<term>" [flags]
```

Query syntax: quotes are ignored (no phrase narrowing); `OR` is treated literally and returns zero hits. Pass one plain bare term per call.

Flags:
- `--query <text>` / `-q <text>` — Search keywords (optional if `--location` is provided).
- `--location <city>` / `-l <city>` — City/province name in Vietnamese or English, or comma-separated list (e.g. `"Ha Noi"`, `"Ho Chi Minh"`, `"Da Nang"`, `"HCM,HN"`). Supports all 63+ provinces/cities.
- `--jobage <days>` — Client-side filter keeping postings published within the last `<days>` days (positive integer). Automatically sorts newest-first (`approvedOn desc`).
- `--page <n>` — 1-indexed page number (default `1`, 20 hits per page).
- `--limit <n>` — Cap total returned results (positive integer, default `20`).
- `--format json|table|plain` — Output format (default `json`).

### Fetch full job detail

```bash
bun run .agents/skills/vietnamworks-search/cli/src/cli.ts detail <jobId|vietnamworks-url> [--format json|plain]
```

Accepts a numeric VietnamWorks job ID (e.g. `2147789`) or a `vietnamworks.com` posting URL.
Non-VietnamWorks URLs are rejected with exit code `1` (`BAD_ID`).

## Usage examples

```bash
# Backend Engineer jobs in Hanoi (last 14 days)
bun run .agents/skills/vietnamworks-search/cli/src/cli.ts search -q "Backend Engineer" -l "Ha Noi" --jobage 14 --format table

# Data Engineer jobs in Ho Chi Minh City and Da Nang
bun run .agents/skills/vietnamworks-search/cli/src/cli.ts search -q "Data Engineer" -l "Ho Chi Minh,Da Nang" --limit 10 --format json

# Nationwide Python search
bun run .agents/skills/vietnamworks-search/cli/src/cli.ts search -q "Python" --jobage 7 --format table

# Vietnamese keyword search in Hai Phong
bun run .agents/skills/vietnamworks-search/cli/src/cli.ts search -q "Kỹ sư phần mềm" -l "Hải Phòng" --format table

# Full posting details (description, requirements, benefits, skills)
bun run .agents/skills/vietnamworks-search/cli/src/cli.ts detail 2147789 --format plain
```

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default — `/scrape` and `/rank` pipelines (`{ meta, results }` for search, object for detail) |
| `table` | Quick human-readable terminal review |
| `plain` | Reading a single posting's full description (`detail`), piping into `tools/posting_guard.py` |

Errors are written to **stderr** as `{ "error": "...", "code": "..." }` with exit code `1`.

## Notes

- Supports all 63+ Vietnam provinces/cities (both Vietnamese accented names, unaccented names, English names, and common aliases like `HCM`, `HCMC`, `Saigon`, `HN`, `DN`).
- VietnamWorks' API ignores `ranges` on `approvedOn`, so `--jobage` filters client-side against `approvedOn` (falling back to `createdOn`) while sorting newest-first.
- `robots.txt` permits public job search and listing pages (private profile, login, apply, and legacy AJAX paths are disallowed and never accessed by this CLI).
