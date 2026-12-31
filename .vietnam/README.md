# Vietnam Market Adaptation Layer (`.vietnam/`)

This directory holds the **Vietnam-specific market context, evaluation guidance, writing conventions, and static reference data** for `ai-job-search-in-VietNam`.

It is deliberately isolated from `.claude/skills/job-application-assistant/` so upstream updates never collide with numbered upstream files (`01-`..`10-`).

---

## Core Design Rules

1. **English-first architecture, bilingual VI/EN output:** System commands, docs, and framework structure stay in English for clean upstream sync. The agent communicates in whichever language the user uses (Vietnamese or English) and generates CVs, cover letters, and outreach messages in Vietnamese or English according to the posting and candidate profile.
2. **Single source of truth for candidate data:** Personal profile data, target cities, target roles, languages, and personal deal-breakers stay in upstream's profile files (`CLAUDE.md`, `01-candidate-profile.md`, `04-job-evaluation.md`, `search-queries.md`). Nothing under `.vietnam/` stores personal data.
3. **Upstream Job Matching preserved:** Upstream's scoring dimensions, weights (`30/25/15/30`), verdict bands, Language Gate, and Eligibility Gate (`04-job-evaluation.md` and `tools/rank_state.py`) remain unchanged. Files here add Vietnam-specific interpretation, deal-breakers, research sources, and evidence rules on top.
4. **Nationwide by design:** No city (Hanoi, Ho Chi Minh City, Da Nang, etc.), industry, or seniority level is hardcoded into core logic.

---

## Directory Index & Context Loading Map

| File | Purpose | Loaded Via |
|---|---|---|
| [context/vn-market-context.md](context/vn-market-context.md) | Reading Vietnam JDs, seniority levels, work modes, outreach etiquette, labor & compensation terms (with statutory sources and dates) | Pointer from `04-job-evaluation.md` (`/rank`, `/apply`, `/interview`) |
| [context/vn-writing-style.md](context/vn-writing-style.md) | Natural Vietnamese writing style for CVs, cover letters, application emails, HR messages, and follow-ups | Pointer from `03-writing-style.md` (`/apply` Step 2 & Step 3) |
| [evaluation/vn-job-evaluation.md](evaluation/vn-job-evaluation.md) | Vietnam deal-breakers, evidence taxonomy, district-level commute evaluation, Vietnam company research checklist, and HR inquiry etiquette | Pointer from `04-job-evaluation.md` (`/rank`, `/apply`, `/interview`) |
| [reference/vn-salary-guide.md](reference/vn-salary-guide.md) | Vietnam salary benchmarking methodology, VND/USD gross/net schema, and provenance requirements for `salary_data.json` | Pointer from `04-job-evaluation.md` (`/apply` Step 1) |
| [reference/locations.json](reference/locations.json) | Static nationwide reference of Vietnam's 63 provinces/cities, regions, aliases, and portal mappings | Reference data for tools and tests |

---

## Related Official Upstream Extension Points

- **Vietnamese CV & Cover Letter Templates:** `templates/cv/vn-moderncv/` and `templates/cover_letters/vn-cover/` (managed via `/add-template --list`, `/add-template --use vn-moderncv`, `/add-template --use vn-cover`, or `/add-template --use default`).
- **Vietnam Job Portal CLIs:** `.agents/skills/linkedin-search/`, `.agents/skills/vietnamworks-search/`, `.agents/skills/itviec-search/` (see `docs/PORTAL_SUPPORT_MATRIX.md`).
