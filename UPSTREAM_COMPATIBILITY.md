# Upstream Compatibility & Sync Policy

This file tracks how `ThinhTran-codee/ai-job-search-in-VietNam` relates to upstream (`ai-job-search-dev/ai-job-search`) so upstream releases can be evaluated and merged cleanly without breaking the Vietnam adaptation.

---

## 1. Upstream Baseline

| Field | Value |
|---|---|
| **Upstream repository** | `https://github.com/ai-job-search-dev/ai-job-search` |
| **Base commit** | `6af107c` (`fix(gmail-sync): keep other companies' mail for the next full sync (#983)`) |
| **Last audit / sync date** | `2026-12-31` |
| **Pinned Bun version** | `1.5.0` (`.bun-version`) |

### Upstream `framework_version` Snapshot at Base Commit
| File | `framework_version` |
|---|---|
| `AGENTS.md` | `1.0.1` |
| `.claude/skills/job-application-assistant/SKILL.md` | `1.3.9` |
| `.claude/skills/job-application-assistant/03-writing-style.md` | `1.2.1` |
| `.claude/skills/job-application-assistant/04-job-evaluation.md` | `1.3.0` |
| `.claude/skills/job-application-assistant/05-cv-templates.md` | `1.4.14` |
| `.claude/skills/job-application-assistant/06-cover-letter-templates.md` | `1.0.6` |
| `.claude/skills/job-application-assistant/08-application-forms.md` | `1.0.0` |

---

## 2. File Ownership & Upstream Surface Map

### 2.1. Upstream Files Kept Unmodified (Zero-Conflict Zone)
- `.github/workflows/ci.yml` and `.github/workflows/actions.lock`
- `cv/main_example.tex`, `cover_letters/cover.cls`, `cover_letters/cover_example.tex`
- All `.claude/commands/*.md` and `.claude/agents/*.md`
- `.claude/skills/job-application-assistant/{01,02,05,06,07,08,09,10}-*.md`

### 2.2. Upstream Files Modified (Minimal-Touch Surface)

| Upstream File | Status & Touch (Phase) | Rationale |
|---|---|---|
| `.claude/skills/job-scraper/search-queries.md` | **Applied (Phase 2)** — Added Vietnam installed portal list & WebSearch fallback boards (TopCV, TopDev, Glints, CareerViet), keeping all `[YOUR_...]` placeholders intact | Document Batch 1 CLIs and compliant WebSearch fallbacks for `/scrape`. |
| `.claude/settings.json` & `tools/security_guards.py` | **Applied (Phase 2)** — Added 3 per-portal `Bash(bun run .agents/skills/<name>/cli/src/cli.ts:*)` allowlist entries (`linkedin-search`, `itviec-search`, `vietnamworks-search`) in lockstep | Required by `/add-portal` Step 5 and enforced by `tools/security_guards.py`. |
| `AGENTS.md` | **Applied (Phase 3)** — +2-line pointer to `.vietnam/README.md` | Ensure every agent runtime discovers the Vietnam bilingual layer at session start. |
| `.claude/skills/job-application-assistant/03-writing-style.md` | **Applied (Phase 3)** — +1-line pointer to `.vietnam/context/vn-writing-style.md` | Loaded automatically by `/apply` Step 2 & Step 3 (`application-reviewer`). |
| `.claude/skills/job-application-assistant/04-job-evaluation.md` | **Applied (Phase 3)** — +3-line pointer to `.vietnam/evaluation/vn-job-evaluation.md`, `.vietnam/context/vn-market-context.md`, and `.vietnam/reference/vn-salary-guide.md` | Loaded automatically by `/rank`, `/apply` Step 1 & Step 3, and `/interview`. |
| `salary_lookup.py` & `tools/rank_state.py` | **Applied (Phase 3)** — Additive Vietnamese normalization (`đ`→`d`, legal prefixes/suffixes, Vietnam city aliases) strictly at match time | Preserve raw company names and all upstream weights, gates, and tests. |
| `README.md` | **Applied (Phase 4)** — Added Vietnam Community Adaptation header & summary pointing to `README.vi.md`, templates, portals, and private-clone guide | Entry point for community users while preserving upstream README below. |
| `.github/workflows/actions.lock` | **Applied (Phase 4)** — Registered `.github/workflows/vn-community-guards.yml` using only already-pinned `actions/checkout@v7.0.1` and `actions/setup-python@v7.1.0` | Required so upstream `actions-lock` CI job stays green without touching `ci.yml`. |

### 2.3. Vietnam-Specific Additive Extensions (Isolated from Upstream)
- `docs/ARCHITECTURE_AUDIT.md`, `docs/VIETNAM_GAP_ANALYSIS.md`, `UPSTREAM_COMPATIBILITY.md` (Phase 0 — committed `a6d7ae5`)
- `templates/cv/vn-moderncv/`, `templates/cover_letters/vn-cover/`, `tests/test_vn_templates.py` (Phase 1 — committed `c290618`)
- `.agents/skills/{linkedin-search,itviec-search,vietnamworks-search}/`, `docs/PORTAL_SUPPORT_MATRIX.md` (Phase 2 — committed `15a80fe`..`4ceefa0`)
- `.vietnam/{README.md,context/,evaluation/,reference/}`, `tests/test_vn_market_intelligence.py` (Phase 3 — committed `7a1b1a6`..`5cad5d4`)
- `README.vi.md`, `tools/check_vn_community.py`, `tests/test_vn_community_guards.py`, `.github/workflows/vn-community-guards.yml` (Phase 4)

---

## 3. Upstream Changes That Could Impact This Adaptation

Watch for upstream PRs/releases touching:
1. **Portal CLI contract** (`.claude/commands/add-portal.md`, `.claude/skills/job-scraper/SKILL.md`, `tools/security_guards.py` Bun/lockfile rules).
2. **`/add-template` manifest format** (`templates/**/TEMPLATE.md` or `ACTIVE-TEMPLATE` managed block in `05`/`06`).
3. **`tools/rank_state.py` scoring/gate contract** (`WEIGHTS`, `BANDS`, `AGENT_STATUSES`, `GATE_VERDICTS`, `company_key()`).
4. **`tools/verify_pdf.py` / `tools/verify_layout.py`** CLI flags or dump-path constraints.
5. **`tools/security_guards.py`** allowlists (`ALLOWED_PERMISSIONS`, `REQUIRED_IGNORE_RULES`, `ALLOWED_IGNORE_NEGATIONS`).

---

## 4. How to Check and Sync Upstream Updates

Do **not** blindly auto-merge upstream `master`. Sync deliberately against tagged upstream releases:

1. Ensure the `upstream` remote is configured:
   ```bash
   git remote add upstream https://github.com/ai-job-search-dev/ai-job-search.git
   git fetch upstream --tags
   ```
2. Preview affected files and triage commits before merging:
   ```bash
   python tools/check_upstream_updates.py
   python tools/upstream_triage.py
   ```
3. Merge a tagged release into a dedicated sync branch, resolve any minimal-touch pointer conflicts, and update the baseline commit and `framework_version` table in this file.
4. Run the full verification suite before merging to `master`:
   ```bash
   uv run --locked tools/lint_skills.py
   uv run --locked tools/security_guards.py
   uv run --locked python -m unittest discover -s tests -t . -v
   ```
   Plus `bun run typecheck` and `bun test` in every `.agents/skills/*/cli/` directory, and the Vietnamese + English PDF smoke tests.
