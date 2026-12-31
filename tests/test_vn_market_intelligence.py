"""Phase 3 tests for Vietnam market intelligence, context wiring, and normalization.

Verifies:
1. All `.vietnam/` context, evaluation, and reference files exist and are linked
   from `AGENTS.md`, `03-writing-style.md`, and `04-job-evaluation.md`.
2. `.vietnam/reference/locations.json` covers all 63 Vietnam provinces cleanly.
3. `salary_lookup.py` matches Vietnamese company names (đ/Đ, legal prefixes/suffixes),
   preserves raw company names, supports nationwide Vietnam city aliases (`TP.HCM`,
   `HCMC`, `Sài Gòn`, `HN`, `Đà Nẵng`), and preserves Nordic/upstream behavior.
4. `tools/rank_state.py` `company_key()` normalizes Vietnamese legal prefixes/suffixes
   and `đ`/`Đ` for Rule 8 prior-outcome matching while never reducing a company to empty
   and preserving upstream `WEIGHTS`, `BANDS`, `AGENT_STATUSES`, and `GATE_VERDICTS`.
"""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "tools"))

import rank_state  # noqa: E402
import salary_lookup  # noqa: E402


class VietnamContextWiringTests(unittest.TestCase):
    """Verify `.vietnam/` files exist and upstream pointers resolve cleanly."""

    EXPECTED_FILES = (
        ".vietnam/README.md",
        ".vietnam/context/vn-market-context.md",
        ".vietnam/context/vn-writing-style.md",
        ".vietnam/evaluation/vn-job-evaluation.md",
        ".vietnam/reference/vn-salary-guide.md",
        ".vietnam/reference/locations.json",
    )

    def test_vietnam_files_exist_and_have_no_personal_data(self) -> None:
        for rel in self.EXPECTED_FILES:
            path = ROOT / rel
            self.assertTrue(path.is_file(), f"missing {rel}")
            text = path.read_text(encoding="utf-8")
            self.assertNotRegex(text, r"@[a-zA-Z0-9.-]*gmail\.com")

    def test_upstream_pointers_reference_existing_vietnam_files(self) -> None:
        agents = (ROOT / "AGENTS.md").read_text(encoding="utf-8")
        self.assertIn(".vietnam/README.md", agents)

        writing = (
            ROOT / ".claude/skills/job-application-assistant/03-writing-style.md"
        ).read_text(encoding="utf-8")
        self.assertIn(".vietnam/context/vn-writing-style.md", writing)

        evaluation = (
            ROOT / ".claude/skills/job-application-assistant/04-job-evaluation.md"
        ).read_text(encoding="utf-8")
        self.assertIn(".vietnam/evaluation/vn-job-evaluation.md", evaluation)
        self.assertIn(".vietnam/context/vn-market-context.md", evaluation)
        self.assertIn(".vietnam/reference/vn-salary-guide.md", evaluation)

    def test_locations_reference_covers_all_63_provinces(self) -> None:
        data = json.loads((ROOT / ".vietnam/reference/locations.json").read_text(encoding="utf-8"))
        provinces = data["provinces"]
        self.assertEqual(len(provinces), 63)
        codes = [p["code"] for p in provinces]
        self.assertEqual(len(codes), len(set(codes)), "province codes must be unique")
        for required in ("HN", "HCM", "DN", "HP", "CT"):
            self.assertIn(required, codes)


class VietnamSalaryLookupTests(unittest.TestCase):
    """Verify Vietnamese company & city matching while preserving raw names & Nordic support."""

    SAMPLE_DATA = {
        "metadata": {
            "source": "Synthetic Vietnam Benchmark 2026",
            "updated_date": "2026-12-31",
            "currency": "VND",
            "period": "monthly",
            "gross_net": "gross",
            "confidence": "medium",
            "index_baseline": 0,
            "index_label": "Monthly Gross (M VND)",
        },
        "companies": [
            {
                "company": "Công ty Cổ phần FPT",
                "city": "Hà Nội",
                "categories": {"senior_backend": {"count": 20, "index": 48.0}},
            },
            {
                "company": "Công ty TNHH Grab Việt Nam",
                "city": "Hồ Chí Minh",
                "categories": {"mid_backend": {"count": 15, "index": 45.0}},
            },
            {
                "company": "Tập đoàn Điện lực Đà Nẵng",
                "city": "Đà Nẵng",
                "categories": {"engineering": {"count": 10, "index": 30.0}},
            },
            {
                "company": "Ørsted A/S",
                "city": "Fredericia",
                "categories": {"all_employees": {"count": 200, "index": 105.2}},
            },
        ],
    }

    def test_validate_vietnam_salary_schema(self) -> None:
        errors, warnings = salary_lookup.collect_validation_issues(self.SAMPLE_DATA)
        self.assertEqual(errors, [])
        self.assertEqual(warnings, [])

    def test_vietnamese_company_legal_prefixes_suffixes_and_raw_preservation(self) -> None:
        hits = salary_lookup.search_company(self.SAMPLE_DATA, "FPT JSC")
        self.assertEqual(len(hits), 1)
        # Raw official company name must never be mutated
        self.assertEqual(hits[0]["company"], "Công ty Cổ phần FPT")

        hits_grab = salary_lookup.search_company(self.SAMPLE_DATA, "Grab Vietnam Co., Ltd")
        self.assertEqual(len(hits_grab), 1)
        self.assertEqual(hits_grab[0]["company"], "Công ty TNHH Grab Việt Nam")

    def test_vietnamese_d_stroke_and_accent_folding(self) -> None:
        hits = salary_lookup.search_company(self.SAMPLE_DATA, "Dien luc Da Nang")
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["company"], "Tập đoàn Điện lực Đà Nẵng")

    def test_vietnam_city_alias_filtering(self) -> None:
        for alias in ("TP.HCM", "HCM", "HCMC", "Ho Chi Minh City", "Sài Gòn"):
            hits = salary_lookup.search_company(self.SAMPLE_DATA, "Grab", city=alias)
            self.assertEqual(len(hits), 1, f"failed city alias: {alias}")

        for alias in ("HN", "Hanoi", "Hà Nội", "TP. Hà Nội"):
            hits = salary_lookup.search_company(self.SAMPLE_DATA, "FPT", city=alias)
            self.assertEqual(len(hits), 1, f"failed city alias: {alias}")

        # City mismatch excludes entry
        self.assertEqual(salary_lookup.search_company(self.SAMPLE_DATA, "Grab", city="Hà Nội"), [])

    def test_normalize_never_strips_literal_noise_word_to_empty(self) -> None:
        self.assertEqual(salary_lookup.normalize("Vietnam"), "vietnam")
        self.assertEqual(salary_lookup.normalize("TNHH"), "tnhh")

    def test_nordic_regression_preserved(self) -> None:
        hits = salary_lookup.search_company(self.SAMPLE_DATA, "Orsted", city="Fredericia")
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["company"], "Ørsted A/S")


class VietnamRankStateCompanyKeyTests(unittest.TestCase):
    """Verify rank_state.py Vietnamese Rule 8 company_key() and upstream invariants."""

    def test_upstream_scoring_contract_unchanged(self) -> None:
        self.assertEqual(
            rank_state.WEIGHTS,
            {"technical": 0.30, "experience": 0.25, "behavioral": 0.15, "career": 0.30},
        )
        self.assertEqual(rank_state.AGENT_STATUSES, ("scored", "expired", "unreachable"))
        self.assertEqual(rank_state.GATE_VERDICTS, ("PASS", "FAIL", "FLAG"))

    def test_vietnamese_company_key_normalizes_prefixes_suffixes_and_diacritics(self) -> None:
        self.assertEqual(rank_state.company_key("Công ty Cổ phần VNG"), "vng")
        self.assertEqual(rank_state.company_key("VNG JSC"), "vng")
        self.assertEqual(rank_state.company_key("VNG Việt Nam"), "vng")
        self.assertEqual(rank_state.company_key("VNG Vietnam"), "vng")
        self.assertEqual(rank_state.company_key("Công ty TNHH Grab Việt Nam"), "grab")
        self.assertEqual(rank_state.company_key("Tập đoàn Điện lực Đà Nẵng"), "dienlucdanang")

    def test_company_key_never_empties_single_legal_word(self) -> None:
        self.assertEqual(rank_state.company_key("Group"), "group")
        self.assertEqual(rank_state.company_key("TNHH"), "tnhh")


if __name__ == "__main__":
    unittest.main()
