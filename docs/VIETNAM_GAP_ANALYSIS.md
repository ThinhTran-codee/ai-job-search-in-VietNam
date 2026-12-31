# Vietnam Gap Analysis & Prior Art Survey

**Audit date:** 2026-12-31
**Target:** Nationwide, community-first Vietnam adaptation of `ai-job-search` (English-first architecture, bilingual VI/EN output, IT/Tech initial vertical, nationwide schema).

---

## 1. Survey of Existing Vietnam Adaptations & `community-portals`

### 1.1. Existing GitHub Forks (`ai-job-search-vn`)

Three public Vietnam-oriented forks were audited during Phase 0:

| Criterion | `nguyenvansuai/ai-job-search-vn` (5★, 2026-10-22) | `jamesng16/ai-job-search-vn` (2★, 2026-07-10, listed in #78) | `ngxhoangfhaf/ai-job-search-vn` (0★, 2026-06-13) |
|---|---|---|---|
| **Upstream freshness** | ~2 months behind (missing `10-echo-traps.md`, `rank_state.py` past-deadline & Rule 8 `prior_outcome`, `bun.lock` supply-chain guards) | ~5.5 months behind; still retains 4 Danish portals | ~6.5 months behind; still retains 4 Danish portals |
| **Portals implemented** | `vietnamworks-search` (Bun CLI via public JSON API), `itviec-search` (Bun CLI via SSR HTML + JSON-LD), `linkedin-search`, `freehire-search`; TopCV noted as WebFetch | `itviec-search` (Bun CLI), `vieclam24h-search`, `linkedin-search`, `freehire-search`; TopCV/VNW noted as blocked/SPA | Python `main.py` + `.bat` scripts (missing `SKILL.md` and Bun CLI contract) |
| **Testing & CI compliance** | Has offline fixtures (`search.html`, `search.json`, `cli-contract.test.ts`, `parsing.test.ts`) | `smoke.test.ts` makes **live network requests** inside `bun test` (breaks CI policy) and silently ignores unknown flags (`--bogus` exits 0) | Does not conform to upstream CLI or CI contract |
| **Geographic scope** | Nationwide (VietnamWorks `cityId` supports 63 provinces; ITviec supports HCM/HN/Da Nang) | Helper script `scripts/vn-laptop/search-all.sh` defaults to `Ho Chi Minh` and hardcodes `$HOME/Downloads/ai-job-search-vn` | Unstandardized |
| **Vietnamese LaTeX templates** | Strong font choice (**Be Vietnam Pro**, SIL OFL) in `cover_vi.cls`, confirming stock `cover.cls` Lato/Raleway lacks Vietnamese glyphs; placed directly in `cv/` & `cover_letters/` rather than `templates/` (`/add-template`) | None | Basic `cover_vn.cls` only |
| **Market context & language** | Has `10-vietnam-market.md` with useful labor-law/market notes, but **collides with upstream `10-echo-traps.md`**, forces Vietnamese-only conversation, and does not consistently wire context into `/rank`, `/apply`, `/interview` | Translated README only | None |
| **Salary / Rank matching VN** | Not adapted (`salary_lookup.py` still Nordic-only; `rank_state.py` lacks VN company suffixes) | Not adapted | Not adapted |

### 1.2. Upstream `ai-job-search-dev/community-portals` Status
- As of 2026-12-29, `community-portals` contains **29 portals** across `bd`, `be`, `br`, `ch`, `de`, `dk`, `fi`, `gb`, `global` (8 portals including `linkedin-search` and `freehire-search`), `pl`, `tr`, and `ua`.
- **`portals/vn/` does not exist yet.** Clean, contract-compliant Vietnam portal CLIs built in Phase 2 (`itviec-search`, `vietnamworks-search`, etc.) can also be contributed upstream to `community-portals/portals/vn/`.
- **Current 2026-12 `community-portals` test standard:** `cli-contract.test.ts`, `cli-flag-validation.test.ts`, `parsing.test.ts`, `hidden-text.test.ts` (`visibleHtml` + `stripInvisible`), `retry-backoff.test.ts`, `no-network.ts` (hard-fails on external fetch), and `fixtures/README.md` with provenance.

---

## 2. Empirical Vietnam Job Portal Feasibility & Compliance Matrix

*Probed read-only on 2026-12-31 from a Vietnam IP using an honest User-Agent (`Mozilla/5.0 (compatible; ai-job-search-audit/1.0)`). No WAF, Cloudflare, CAPTCHA, or login walls were bypassed.*

| Priority | Portal | `robots.txt` Check | Public Search Probe (Honest UA) | Phase 2 Decision |
|---|---|---|---|---|
| **P0** | **LinkedIn** (`linkedin-search`) | Personal-use notice in `community-portals` | Existing zero-dependency CLI in `community-portals/portals/global/linkedin-search` | **Batch 1 — Reuse & test** across multiple VN cities (`Hanoi, Vietnam`, `Ho Chi Minh City, Vietnam`, `Da Nang, Vietnam`, `Vietnam`) |
| **P0** | **ITviec** (`itviec.com`) | **Permitted** (`User-Agent: * Allow: /`, only `/subscriptions/new` disallowed) | **HTTP 200** (`535 KB` SSR HTML, `server: cloudflare`, VN GeoIP) | **Batch 1 — Build CLI** (SSR HTML search + `application/ld+json` detail, offline fixtures, explicit VN-IP & personal-use note in `SKILL.md`) |
| **P1** | **VietnamWorks** (`vietnamworks.com`) | **Permitted** for public search/job pages (blocks `/my-profile`, `/login`, `/apply`, `/ajax.php`) | **HTTP 200** (`278 KB` Next.js SSR, `server: nginx`, no Cloudflare); public JSON search endpoint `ms.vietnamworks.com/job-search/v1.0/search` | **Batch 1 — Build CLI** (nationwide 63-province `cityId` support, structured JSON fields, offline fixtures; verify ToS & endpoint behavior before implementation) |
| **P2** | **CareerViet** (`careerviet.vn`) | **Permitted** for `/viec-lam/` (disallows `/api/*`, `/vi/jobs/*`, `/en/jobs/*`) | **HTTP 200** (`892 KB` SSR HTML, `server: openresty`, no Cloudflare) | **Batch 2 (Deferred)** — Verify detail page URL compliance against `robots.txt` before deciding CLI vs fallback |
| **P1** | **TopCV** (`topcv.vn`) | Search permitted (`/cv/*`, `/private/*` disallowed) | **HTTP 403** (`server: cloudflare` WAF) | **WebSearch fallback only** — Do not bypass Cloudflare |
| **P1** | **TopDev** (`topdev.vn`) | **HTTP 503** (`server: cloudflare`) | **HTTP 503** (`server: cloudflare` WAF/challenge) | **WebSearch fallback only** — Do not bypass Cloudflare |
| **P2** | **Glints** (`glints.com`) | **Explicitly disallowed** (`disallow: */opportunities/jobs/explore?*`) | HTTP 200 (but search URL violates `robots.txt`) | **WebSearch fallback only** — Strictly honor `robots.txt` |

---

## 3. Gap Analysis: Upstream vs. Vietnam Adaptation Target

| Capability Area | Upstream Baseline | Gap for Vietnam Market | Target Implementation (Phase) |
|---|---|---|---|
| **Vietnamese CV & Cover Letter PDFs** | Stock `moderncv` (Latin Modern) + `cover.cls` (bundled Lato/Raleway **missing Vietnamese glyphs**) | Vietnamese diacritics render blank in `cover.cls`; need clean VI CV/CL templates & verified UTF-8 ATS extraction without touching stock EN templates | **Phase 1:** `templates/cv/vn-moderncv/` and `templates/cover_letters/vn-cover/` (Be Vietnam Pro SIL OFL) registered under `/add-template`, plus VI/EN PDF + ATS regression tests |
| **Vietnam Job Portals** | No built-in portals; no `portals/vn/` in `community-portals` | Need nationwide + IT/Tech Vietnam portals following the exact Bun CLI contract, plus WebSearch fallback queries for blocked/disallowed boards | **Phase 2:** Batch 1 (`linkedin-search`, `itviec-search`, `vietnamworks-search`) + fallback `site:` queries for TopCV/TopDev/Glints in `search-queries.md` |
| **Market Context & Evaluation** | Strong generic 4-dimension + 2-gate framework; examples/review sites are Nordic-centric (`Jobindex`, pre-application phone calls) | Missing VN JD conventions, seniority bands, gross/net & 13th-month salary, full vs. minimum-wage social insurance (sourced & dated), district-level commute evaluation, VN company review sources (ITviec Reviews, ReviewCongTy, Anphabe, tax-ID checks), HR outreach etiquette, and Vietnamese application email/message templates | **Phase 3:** `.vietnam/context/`, `.vietnam/evaluation/`, `.vietnam/reference/` wired via minimal 1–2 line pointers from `AGENTS.md`, `03-writing-style.md`, and `04-job-evaluation.md` (preserving upstream scoring weights & `rank_state.py`) |
| **Salary Lookup & Company Matching** | `salary_lookup.py` handles Nordic spellings/suffixes (`ø/æ/å`, `A/S`, `ApS`); `rank_state.py` `company_key()` lacks VN legal forms | Need Vietnamese `đ`/`Đ` & legal-form matching (`Công ty TNHH`, `Công ty Cổ phần`, `TNHH`, `CP`, `MTV`, `JSC`, `Việt Nam`, `VN`), nationwide city aliases (`TP.HCM`/`HCM`/`HCMC`/`Sài Gòn`, `Hà Nội`/`HN`, `Đà Nẵng`), and VND/USD monthly/annual schema with provenance (source, date, confidence) while preserving raw company names | **Phase 3:** Targeted extensions + unit tests in `tests/` |
| **Community Governance & Safety** | `placeholder-integrity` runs only on `ai-job-search-dev/ai-job-search` | Public community fork needs automated PII/placeholder protection on `master` & PRs without breaking downstream private personal clones or causing `ci.yml` merge conflicts | **Phase 4:** `.github/workflows/vn-community-guards.yml`, `README.md` + `README.vi.md`, contribution guide, and release checklist |

---

## 4. Prioritized Backlog (Confirmed Scope)

1. **Phase 0 (Complete upon commit):** Commit `docs/ARCHITECTURE_AUDIT.md`, `docs/VIETNAM_GAP_ANALYSIS.md`, and `UPSTREAM_COMPATIBILITY.md`; verify upstream baseline tests pass.
2. **Local Environment Setup:** Install Bun (matching `.bun-version`: `1.5.0`), LaTeX (`lualatex` + `xelatex` + required packages), and `pypdf` for local PDF & CLI verification.
3. **Phase 1 — Vietnamese Document Generation:** Build `templates/cv/vn-moderncv/` and `templates/cover_letters/vn-cover/`, test Unicode/ATS extraction and layout, verify stock English templates remain green.
4. **Phase 2 — Vietnam Job Portals (Batch 1):** Integrate `linkedin-search` (multi-city VN tests) + build `itviec-search` and `vietnamworks-search` with full offline fixture test suites; document TopCV/TopDev/Glints as WebSearch fallback only.
5. **Phase 3 — Vietnam Market Intelligence & Evaluation:** Build `.vietnam/` context, deal-breakers, evaluation guidance, reference data, and VN normalization in `salary_lookup.py` / `rank_state.py` with unit tests.
6. **Phase 4 — Community Release & CI:** Add `.github/workflows/vn-community-guards.yml`, update `README.md` / `README.vi.md`, audit repository for PII/secrets, and prepare community release.
