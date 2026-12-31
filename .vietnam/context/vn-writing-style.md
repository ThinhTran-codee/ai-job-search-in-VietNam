# Vietnamese Writing Style & Outreach Guide

**Last reviewed:** 2026-12-31
**Scope:** Complements `.claude/skills/job-application-assistant/03-writing-style.md`, `08-application-forms.md`, and `10-echo-traps.md` whenever drafting Vietnamese CVs, cover letters, application emails, portal free-text fields, or recruiter follow-ups.

All core rules in `03-writing-style.md` (no fabrication, no em-dashes, no clichés, independent claim verification, interview backtrack test) and `10-echo-traps.md` apply unchanged.

---

## 1. Document Language Selection

| Posting Context | CV Language | Cover Letter / Outreach Language |
|---|---|---|
| **Vietnamese JD** (domestic enterprise, bank, general market) | Vietnamese (`templates/cv/vn-moderncv/`) unless candidate profile explicitly mandates English | Vietnamese (`templates/cover_letters/vn-cover/` or Vietnamese email) |
| **English JD** (FDI, MNC, international product/outsourcing IT) | English (stock `cv/main_example.tex`) | English (stock `cover_letters/cover.cls`) |
| **Bilingual JD** | Follow candidate's `CV language` in `CLAUDE.md`; if unset, ask the user (typical default: English for FDI/IT, Vietnamese for domestic companies) | Match CV language |

---

## 2. Natural Vietnamese Tone & Anti-Translation Rules

Vietnamese applications should read like a confident Vietnamese professional wrote them natively — **never** like word-for-word translated English.

- **Register & pronouns:**
  - Formal cover letters & emails: use **"Kính gửi Anh/Chị [Tên] / Bộ phận Tuyển dụng [Công ty],"**, self-refer as **"tôi"** (neutral, professional for all seniority levels; **"em"** may be used only in casual/fresher messages if the user prefers, never forced), close with **"Trân trọng,"**.
  - LinkedIn / short HR messages: polite, direct **"Chào anh/chị [Tên],"** — concise and respectful of their time.
- **Avoid translated clichés:**
  - Cut stiff calques like *"Tôi rất đam mê về..."* ("I am passionate about"), *"Tôi tin rằng mình là ứng viên phù hợp nhất"*, *"đóng góp hết mình cho sự phát triển của quý công ty"*, *"tận dụng tối đa kỹ năng"*, *"sức mạnh tổng hợp"*.
  - Replace with concrete evidence: *"Trong 3 năm làm việc với Python và PostgreSQL, tôi đã..."*
- **Keep technical terms & standard English titles natural:**
  - Do **not** awkwardly translate established technical terms (`Backend`, `CI/CD`, `Kubernetes`, `Microservices`, `REST API`, `Machine Learning`, `Data Pipeline`, `Agile/Scrum`, `Product Owner`).
  - Keep company names, certifications (`AWS Certified Solutions Architect`, `IELTS 7.0`), and tools in their original spelling.
- **Vietnamese CV conventions:**
  - Name order in Vietnamese CVs: **Họ + Tên đệm + Tên** (e.g., `Nguyễn Văn An`).
  - Standard Vietnamese section headings: `Giới thiệu` (or `Mục tiêu nghề nghiệp`), `Năng lực chính`, `Kinh nghiệm làm việc`, `Dự án tiêu biểu`, `Học vấn`, `Chứng chỉ`, `Ngoại ngữ`, `Giải thưởng`, `Người tham chiếu` (`Sẵn sàng cung cấp khi được yêu cầu.`).
  - Date format (ATS-safe ASCII hyphen): `MM/YYYY-Nay` or `YYYY-YYYY` (never `--`).
  - **Personal details (photo, DOB, gender, marital status):** Not required for IT/MNC roles and omitted by default to prevent bias. Only include if a traditional employer explicitly requests them and the user confirms.

---

## 3. Concise Application Email & Portal Pitch (Vietnam Reality)

Many Vietnam employers (especially IT/Tech, startups, and job portals like ITviec, VietnamWorks, TopCV) expect a **short application email or portal introduction box** alongside the CV rather than (or in addition to) a formal 1-page PDF cover letter. Use `08-application-forms.md` grounding rules for every claim.

### Vietnamese Application Email Template (5–8 lines max)

- **Tiêu đề (Subject):** `[Ứng tuyển <Vị trí>] - <Họ và tên> - <Điểm mạnh ngắn gắn với JD>`
  - Example: `[Ứng tuyển Backend Engineer (Python)] - Nguyễn Văn An - 4 năm kinh nghiệm hệ thống dữ liệu`
- **Nội dung (Body):**
  1. Salutation: `Kính gửi Anh/Chị [Tên / Bộ phận Tuyển dụng Công ty X],`
  2. 1 sentence naming the role and source.
  3. 2–3 concise bullets matching top JD requirements with verified metrics/tools from the profile.
  4. 1 specific sentence on why this company/team (verified fact only).
  5. Closing noting attached CV, availability/notice period if relevant, and `Trân trọng,` + full name + phone/LinkedIn.

### Follow-Up Message (After 7–10 Days Without Reply)

Keep to 3–4 polite sentences referencing the exact role and submission date, reaffirming interest with zero pressure, and attaching nothing new unless requested. Draft only — never send automatically.
