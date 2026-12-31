# Vietnam Salary Intelligence Guide

**Last reviewed:** 2026-12-31
**Tool:** `salary_lookup.py` (reads user-supplied, gitignored `salary_data.json` in repo root).

---

## 1. Guiding Principles

1. **Provenance required:** Every benchmark dataset in `salary_data.json` should record its **source**, **updated_date**, **currency** (`VND` or `USD`), **period** (`monthly` or `annual`), **gross_net** (`gross` or `net`), **sample_size** (when known), and **confidence** (`high` / `medium` / `low`).
2. **Never fabricate certainty:** When `salary_data.json` is absent or lacks coverage for a company/role/city, state clearly that no verified local benchmark is available rather than inventing a salary figure.
3. **Preserve raw company names:** Store each company's real/official name verbatim in `companies[].company` (e.g., `"Công ty Cổ phần FPT"`, `"VNG Corporation"`). `salary_lookup.py` normalizes Vietnamese diacritics (`đ`→`d`), legal prefixes/suffixes (`Công ty TNHH`, `Cổ phần`, `JSC`, `Co., Ltd`, `Việt Nam`), and city aliases (`TP.HCM` / `HCM` / `HCMC` / `Sài Gòn` ↔ `Hồ Chí Minh`, `Hà Nội` / `HN` ↔ `Hanoi`) **strictly at match time** without mutating stored names.

---

## 2. Recommended `salary_data.json` Schema for Vietnam (BYO Data)

Fully backward-compatible with upstream `salary_lookup.py --validate`, adding optional Vietnam provenance fields in `metadata`:

```json
{
  "metadata": {
    "source": "Personal research + ITviec / TopDev Salary Report 2026",
    "updated_date": "2026-12-31",
    "currency": "VND",
    "period": "monthly",
    "gross_net": "gross",
    "confidence": "medium",
    "index_baseline": 0,
    "index_label": "Monthly Gross (M VND)",
    "baseline_description": "Approximate monthly gross salary in million VND (excluding 13th-month bonus)"
  },
  "companies": [
    {
      "company": "Công ty Cổ phần Công nghệ Mẫu Việt Nam",
      "city": "Hà Nội",
      "categories": {
        "junior_backend": { "count": 12, "index": 18.5 },
        "mid_backend": { "count": 25, "index": 32.0 },
        "senior_backend": { "count": 14, "index": 52.0 }
      }
    },
    {
      "company": "Example Tech Vietnam Co., Ltd",
      "city": "Hồ Chí Minh",
      "categories": {
        "senior_ai": { "count": 8, "index": 65.0 }
      }
    }
  ]
}
```

> **Note:** `salary_data.json` is gitignored and enforced by `tools/security_guards.py` — never commit personal or proprietary salary datasets to a public repository.

---

## 3. Reputable Public Benchmark Sources for Vietnam

Users building their own `salary_data.json` or benchmarking an offer can reference:

- **ITviec Vietnam IT Market & Salary Report** (annual IT/Tech benchmarks by stack, seniority, and city — Hanoi, HCMC, Da Nang).
- **TopDev Vietnam IT Market Report** (annual IT/Tech hiring & compensation trends).
- **Robert Walters / Michael Page / Adecco / ManpowerGroup Vietnam Salary Guides** (annual cross-industry & mid-to-senior corporate benchmarks in VND/USD).
- **Verified peer & community disclosures** (always tag with `confidence: "low"` and small `sample_size` when anecdotal).

Always compare offers on **total annual compensation** (monthly base × 12 + guaranteed 13th-month salary + realistic bonus + full-salary vs. minimum-wage SI difference + private healthcare), not monthly headline alone.
