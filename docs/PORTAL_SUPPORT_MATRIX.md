# Vietnam Portal Support Matrix

**Last verified:** 2026-12-31
**Compliance policy:** Never bypass Cloudflare/WAF, CAPTCHAs, login walls, or `robots.txt` disallow rules. Every supported CLI uses zero runtime dependencies, an honest `User-Agent`, exponential backoff on 429/5xx, `visibleHtml` + `stripInvisible` output hygiene, and 100% offline fixture tests (`no-network.ts`).

---

## 1. Portal Status Matrix

| Portal | Scope | Status | Skill Folder / Access Path | Compliance & Technical Notes |
|---|---|---|---|---|
| **LinkedIn** (`linkedin.com/jobs`) | Global + Vietnam (multi-city, remote) | **Supported (CLI)** | `.agents/skills/linkedin-search/` (from `ai-job-search-dev/community-portals`) | Personal-use notice per LinkedIn ToS. Verified live for `Hanoi, Vietnam` and `Ho Chi Minh City, Vietnam`. 114 offline tests pass. |
| **VietnamWorks** (`vietnamworks.com`) | Nationwide Vietnam (63+ provinces/cities, IT + general) | **Supported (CLI)** | `.agents/skills/vietnamworks-search/` | Public JSON search API (`ms.vietnamworks.com/job-search/v1.0/search`); `robots.txt` permits public job pages. Client-side `--jobage` filtering. 20 offline tests pass. |
| **ITviec** (`itviec.com`) | Vietnam IT/Tech (Hanoi, HCMC, Da Nang, Others) | **Supported (CLI)** | `.agents/skills/itviec-search/` | `robots.txt` explicitly permits `/` (except `/subscriptions/new`). SSR HTML search + Schema.org `JobPosting` JSON-LD detail. **Requires Vietnam IP for live queries** (Cloudflare GeoIP); 19 offline tests pass anywhere. |
| **TopCV** (`topcv.vn`) | Nationwide Vietnam (general + IT) | **Fallback-only (WebSearch)** | `site:topcv.vn/viec-lam` in `search-queries.md` | Cloudflare HTTP 403 WAF on honest UA. Not scraped by CLI. |
| **TopDev** (`topdev.vn`) | Vietnam IT/Tech | **Fallback-only (WebSearch)** | `site:topdev.vn/detail-jobs` in `search-queries.md` | Cloudflare HTTP 503 challenge on honest UA (including `robots.txt`). Not scraped by CLI. |
| **Glints** (`glints.com/vn`) | Southeast Asia / Vietnam | **Fallback-only (WebSearch)** | `site:glints.com/vn/opportunities/jobs` in `search-queries.md` | `robots.txt` explicitly disallows `*/opportunities/jobs/explore?*`. Not scraped by CLI. |
| **CareerViet** (`careerviet.vn`) | Nationwide Vietnam (general) | **Deferred (Batch 2) / WebSearch fallback** | `site:careerviet.vn/vi/tim-viec-lam` | `/viec-lam/` returns HTTP 200 without Cloudflare, while `robots.txt` disallows `/api/*`, `/vi/jobs/*`, `/en/jobs/*`. Detail-page URL compliance to be verified before deciding CLI vs fallback. |

---

## 2. Disabling a Portal Temporarily

To keep a portal installed while skipping it during `/scrape`, add `enabled: false` to the frontmatter of `.agents/skills/<portal>-search/SKILL.md` (supported natively by `/scrape`).

---

## 3. Adding or Contributing a New Vietnam Portal

1. Check `robots.txt`, Terms of Service, and public reachability with an honest `User-Agent` before writing any code.
2. Scaffold with `/add-portal` (following `.claude/commands/add-portal.md`), keeping zero runtime dependencies, `visibleHtml` + `stripInvisible`, strict flag validation, and offline fixture tests with `no-network.ts`.
3. Register its pre-approval grant in both `.claude/settings.json` and `ALLOWED_PERMISSIONS` in `tools/security_guards.py` in the same commit.
4. Run `bun install --ignore-scripts`, `bun run typecheck`, `bun test`, `uv run --locked tools/lint_skills.py`, and `uv run --locked tools/security_guards.py`.
5. Consider also contributing clean Vietnam portal CLIs upstream to `ai-job-search-dev/community-portals` under `portals/vn/`.
