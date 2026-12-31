# Architecture Audit: Upstream `ai-job-search` & Vietnam Adaptation Design

**Audit date:** 2026-12-31
**Base upstream commit:** `6af107c` (`fix(gmail-sync): keep other companies' mail for the next full sync (#983)`)
**Scope:** Extension points, agent context loading, `/rank` & state tool schemas, CI workflows, `security_guards.py`, and safe `placeholder-integrity` design for a public community adaptation.

---

## 1. Official Upstream Extension Points

Upstream (`ai-job-search-dev/ai-job-search`) deliberately remains market-agnostic and exposes five official extension points. This Vietnam adaptation builds strictly on these mechanisms rather than inventing parallel registries or config trees:

| Extension Point | Official Path | Discovery / Wiring Mechanism |
|---|---|---|
| **Portal CLIs** | `.agents/skills/<name>-search/` | Auto-discovered via `.agents/skills/*/SKILL.md` by `/scrape`, `/apply` (`posting-fetcher`), `/rank` (`posting-scorer`), and CI `discover-clis` (`*/cli/package.json`). Supports `enabled: false` in frontmatter. |
| **Document Templates** | `templates/cv/<name>/` and `templates/cover_letters/<name>/` | Auto-discovered by `/add-template` via `templates/**/TEMPLATE.md`. Activation (`--use <name>`) writes an `ACTIVE-TEMPLATE` managed block to `05-cv-templates.md` / `06-cover-letter-templates.md`, which `/apply` resolves before drafting and compiling. |
| **Application Form Fields** | `.claude/skills/job-application-assistant/08-application-forms.md` | Offered automatically by `/apply` Step 6b as a third artifact for portal free-text fields (self-introductions, structured projects, character-limited pitches). |
| **Salary Benchmark Data** | `salary_data.json` (gitignored) + `salary_lookup.py` | Invoked by `/apply` Step 1 (`salary_lookup.py "<Company>" --json [--city "<City>"]`). Gracefully skipped if absent. |
| **Fork-local `.gitignore` negations** | `.github/security-guards-local.txt` | Read by `tools/security_guards.py` (`LOCAL_NEGATIONS_FILE`) so forks can allow extra `!pattern` rules without editing `security_guards.py`. |

---

## 2. Exact Agent Context Loading Map

Every workflow reads an explicit list of files. A Vietnam context file only takes effect when loaded on the actual execution path.

| Workflow / Subagent | Upstream Files Loaded Directly | Vietnam Context Integration Point (Minimal Touch) |
|---|---|---|
| **Session root** | `AGENTS.md`, `CLAUDE.md` | Short Vietnam Adaptation pointer in `AGENTS.md` → `.vietnam/README.md` (bilingual policy & index). |
| **`/setup`** (`.claude/commands/setup.md`) | `01` through `07` in parallel (Step A2) | Reaches Vietnam conventions via pointers in `03` and `04`; candidate data stays in upstream profile files (single source of truth). |
| **`/scrape`** (`.claude/skills/job-scraper/SKILL.md`) | `search-queries.md`, `.agents/skills/*/SKILL.md` | Vietnam portal CLIs auto-discovered; WebSearch fallback `site:` blocks documented in `search-queries.md`. |
| **`/rank`** (`.claude/commands/rank.md`) + `posting-scorer` | `04-job-evaluation.md`, `01-candidate-profile.md` (Step 1 → inline rubric passed to `posting-scorer`) | Pointer in `04-job-evaluation.md` → `.vietnam/evaluation/` & `.vietnam/context/vn-job-evaluation.md`. |
| **`/apply` Step 1** (`.claude/commands/apply.md`) | `04-job-evaluation.md`, `01-candidate-profile.md`, `salary_lookup.py` | Loaded via `04-job-evaluation.md` pointer. |
| **`/apply` Step 2** (Drafter) | `03-writing-style.md`, `05-cv-templates.md`, `06-cover-letter-templates.md`, `10-echo-traps.md` | Pointer in `03-writing-style.md` → `.vietnam/context/vn-writing-style.md`. Vietnamese templates activated via `ACTIVE-TEMPLATE` in `05` / `06`. |
| **`/apply` Step 3** (`application-reviewer`) | `01`, `02`, `03`, `04`, `10-echo-traps.md`, `cv/main_example.tex`, `CLAUDE.md` | Inherits both `03` and `04` pointers automatically. |
| **`/interview`** (`.claude/commands/interview.md`) | `07-interview-prep.md`, `01`, `02`, `04-job-evaluation.md` | Inherits `04-job-evaluation.md` pointer (Vietnam company review sources & compensation/interview conventions). |

### Why Vietnam Context Lives Under `.vietnam/` (Not `.claude/skills/job-application-assistant/`)
1. **No filename collisions with upstream:** Upstream numbers files `01-` through `10-` (`10-echo-traps.md` was added recently; an existing community fork that created `10-vietnam-market.md` collided directly with upstream).
2. **`tools/check_framework_version.py` compatibility:** That script globs `.claude/skills/job-application-assistant/*.md` and enforces `framework_version` frontmatter bumps. Keeping Vietnam-specific markdown under `.vietnam/` avoids colliding with upstream version markers.
3. **Minimal upstream diff:** Only short 1–2 line pointers are added to `AGENTS.md`, `03-writing-style.md`, and `04-job-evaluation.md`.

---

## 3. Data Schemas & State Tool Contracts

### 3.1. `/rank` & `tools/rank_state.py`
Upstream hardcodes and unit-tests (`tests/test_rank_command.py`) the following contract:
- **Scoring weights (`WEIGHTS`):** `technical: 0.30`, `experience: 0.25`, `behavioral: 0.15`, `career: 0.30` (computed with exact decimal arithmetic via `fractions.Fraction`).
- **Verdict bands (`BANDS`):** `Strong Fit` (75+), `Good Fit` (60–74), `Moderate Fit` (45–59), `Weak Fit` (30–44), `Poor Fit` (<30).
- **Agent statuses (`AGENT_STATUSES`):** `"scored" | "expired" | "unreachable"`.
- **Gate verdicts (`GATE_VERDICTS`):** `"PASS" | "FAIL" | "FLAG"` for both `location_verdict` and `language_gate` (`"FAIL"` vetoes shortlist inclusion).
- **Scoring agent JSON output:**
  ```json
  {
    "key": "<canonical key from tools/job_key.py>",
    "status": "scored | expired | unreachable",
    "fetch_error": "<short plain text <= 200 chars, only when unreachable>",
    "scores": { "technical": 0, "experience": 0, "behavioral": 0, "career": 0 },
    "location_verdict": "PASS | FAIL | FLAG",
    "language_gate": "PASS | FAIL | FLAG",
    "language_note": "<only when FLAG or FAIL>",
    "deadline": "YYYY-MM-DD | null",
    "strengths": ["1-3 bullets"],
    "gaps": ["1-3 bullets"],
    "language": "<posting language>",
    "guard": "clean | <verbatim posting_guard verdict>"
  }
  ```
- **Architectural decision:** Keep upstream's Job Matching framework and weights intact. Add Vietnam-specific evaluation context (deal-breakers, district-level commute evaluation, gross/net & SI evaluation, Vietnamese company research checklist) as an additive evaluation layer that informs the existing dimensions and gates without breaking `rank_state.py` or `tests/test_rank_command.py`.

### 3.2. `tools/scrape_state.py` & `tools/job_key.py`
- **`scrape_state.py store` required fields:** `title`, `url`, `company` (`str | null`), `first_seen`, `posted_date`, `deadline`, `fit` (`high|medium|low`), `status` (`new|skipped|expired`), `portal`, `source` (`cli|websearch`). Additional portal fields (`location`, `salary`, `employment_type`, `work_mode`) are preserved verbatim.
- **`job_key.py` Vietnamese readiness:** `_LATIN_FOLD` already maps `"đ": "d"` and `"Đ": "D"`, and NFKD decomposition preserves all other Vietnamese Latin letters cleanly while keeping `C++`/`C#` distinct.
- **State write confinement:** `check_state_target()` restricts `rank_state.py` and `job_key.py` writes strictly to `.json` files inside `job_scraper/`.

### 3.3. Specific Vietnamese Tool Gaps Found
1. **`tools/rank_state.py` (`company_key()`):** Used for Rule 8 (`prior_outcome` matching against `job_search_tracker.csv`). Currently strips only *trailing* Western `LEGAL_FORMS` (`a/s`, `gmbh`, `ltd`, `inc`, ...) and `COUNTRIES` (`Vietnam` exists, `Việt Nam`/`VN` do not). It does not normalize Vietnamese `đ`/`Đ` or leading/trailing Vietnamese legal forms (`Công ty TNHH`, `Công ty Cổ phần`, `TNHH`, `CP`, `MTV`, `JSC`, `Tập đoàn`). Note: `company_key()` is strictly a matching key and never mutates raw stored company names.
2. **`salary_lookup.py`:** Currently hardcodes Nordic `SPELLING_VARIANTS` (`ø`, `æ`, `å`) and Danish `STRIP_PATTERNS` (`a/s`, `aps`, `danmark`). Needs Vietnamese character/company/city alias normalization while preserving raw company names and supporting VND/USD monthly/annual metadata.
3. **`tools/verify_pdf.py`:** Supports NFC normalization, `--ascii-dates`, and `--dump-text` (write-confined to `cv/` and `cover_letters/`). Phase 1 will verify Vietnamese diacritic extraction and add regression tests for Vietnamese templates.

---

## 4. CI, `security_guards.py` & Safe `placeholder-integrity` Design

### 4.1. Upstream CI Overview (`.github/workflows/ci.yml`)
- **Runs on all repos (including forks):** `lint` (`tools/lint_skills.py`), `security-guards` (`tools/security_guards.py`), `actions-lock`, `python-tests` (Python 3.10–3.14, no-dev, Windows Git Bash), `latex-smoke` (`texlive-latest` + `debian-bookworm`), `discover-clis` → `cli-checks` → `cli-checks-result`.
- **Gated to upstream only (`if: github.repository == 'ai-job-search-dev/ai-job-search'`):** `check_framework_version.py`, `placeholder-integrity`, and `UPSTREAM=true` page-count/content assertions in `latex-smoke`.

### 4.2. Supply-Chain Guards (`tools/security_guards.py`)
1. **`.claude/settings.json`:** Every entry in `permissions.allow` must match `ALLOWED_PERMISSIONS` in `tools/security_guards.py` (when adding a VN portal CLI grant for `/scrape`, update both in the same commit per `/add-portal`). Top-level keys are restricted to `permissions` and `hooks`; `ALLOWED_HOOKS` is empty.
2. **`.gitignore`:** All `REQUIRED_IGNORE_RULES` must remain present; any new `!pattern` negation must be listed in `.github/security-guards-local.txt` (fork-local allowlist).
3. **`.agents/**/package.json` & `bun.lock`:** No lifecycle scripts (`preinstall`, `install`, `postinstall`, `prepare`, ...), no `trustedDependencies`, no `workspaces`, no `bunfig.toml`/`.npmrc`; all `bun.lock` packages must resolve from the standard npm registry.
4. **Skill/command/agent frontmatter:** Every portal `SKILL.md` `allowed-tools` may only grant its own CLI (`Bash(bun run .agents/skills/<name>/cli/src/cli.ts *)`).

### 4.3. Enabling `placeholder-integrity` Safely on a Public Community Repo

> **Security boundary:** GitHub Actions runs *after* a commit is pushed. If personal data is pushed to a public branch or PR, it is already exposed in Git history even when CI fails. Therefore CI guards must be combined with branch protection and pre-push guidance.

**Three-layer design (zero edits to upstream `.github/workflows/ci.yml`):**

1. **Layer 1 — Dedicated community workflow (`.github/workflows/vn-community-guards.yml`):**
   - Gated with `if: github.repository == 'ThinhTran-codee/ai-job-search-in-VietNam'`.
   - **Why this protects downstream users:** Anyone cloning or forking this repo into a private repository for personal job hunting (`<user>/my-job-search`) has a different `github.repository`, so the community placeholder guard automatically skips and their personal CI stays green after `/setup`.
   - **Why a separate workflow file:** Avoids merge conflicts with upstream `ci.yml` and avoids touching upstream's `actions.lock` entries unnecessarily.
   - **Checks run on every push & PR to the community repo:**
     - *Placeholder integrity:* asserts `[YOUR_NAME]`, `[your.email@example.com]`, `[YOUR_EMAIL]`, `[YOUR_PRIMARY_SKILLS]` in upstream template files **and** `[YOUR_...]` tokens in every `templates/cv/*/template.*` and `templates/cover_letters/*/template.*`.
     - *Tracked personal-data guard:* inspects `git ls-files` to fail if personal files were force-committed (`job_search_tracker.csv`, `salary_data.json`, `**/seen_jobs.json`, `documents/**` other than `README.md`/`.gitkeep`, `cv/main_*.tex` other than `main_example.tex`, `cover_letters/cover_*.tex` other than `cover_example.tex`, `company_research/*.json`, `.env*`).
     - *PII pattern guard:* scans tracked template/doc files (with explicit synthetic allowlist such as `example.com` and `tests/fixtures/`) for real personal emails, Vietnamese phone numbers, 12-digit CCCD patterns, and API secrets.
     - *Vietnamese LaTeX smoke test:* compiles Vietnamese templates under `templates/` and verifies PDF page counts, layout, and Vietnamese Unicode text extraction.
2. **Layer 2 — GitHub Branch Protection on `master`:** Require PRs, require passing status checks (`lint`, `security-guards`, `python-tests`, `cli-checks-result`, `vn-community-guards`), disallow force-push.
3. **Layer 3 — Pre-push hygiene:** Prominently document the private-copy workflow in `README.md` / `README.vi.md` (for personal use, never push `/setup` output to a public fork), preserve `/setup` Step 0's public-fork warning, and offer an optional local check script (`python tools/check_vn_community.py`) that contributors can run before pushing (without adding Claude Code hooks, preserving `ALLOWED_HOOKS = set()`).
