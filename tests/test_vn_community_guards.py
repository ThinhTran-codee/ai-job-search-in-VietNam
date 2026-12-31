"""Unit tests for tools/check_vn_community.py (community placeholder & PII guards)."""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

import check_vn_community  # noqa: E402


class CommunityGuardsTests(unittest.TestCase):
    def test_current_repository_passes_all_community_guards(self) -> None:
        errors = check_vn_community.run_all_checks(ROOT)
        self.assertEqual(errors, [], f"Unexpected community guard failures: {errors}")

    def test_placeholder_check_detects_replaced_personal_data(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for rel, tokens in check_vn_community.REQUIRED_PLACEHOLDERS:
                p = root / rel
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text("\n".join(tokens) + "\n", encoding="utf-8")

            self.assertEqual(check_vn_community.check_placeholders(root), [])

            # Simulate someone running /setup and replacing [YOUR_NAME] in CLAUDE.md
            (root / "CLAUDE.md").write_text("# Profile for Nguyen Van A\n", encoding="utf-8")
            errs = check_vn_community.check_placeholders(root)
            self.assertTrue(any("CLAUDE.md" in e for e in errs))

    def test_tracked_personal_data_guard_catches_force_added_files(self) -> None:
        safe = [
            "CLAUDE.md",
            "cv/main_example.tex",
            "cover_letters/cover_example.tex",
            "documents/cv/.gitkeep",
            "documents/README.md",
            "templates/cv/vn-moderncv/template.tex",
        ]
        self.assertEqual(check_vn_community.check_tracked_personal_files(safe), [])

        leaked = [
            "job_search_tracker.csv",
            "salary_data.json",
            "job_scraper/seen_jobs.json",
            "cv/main_acme_backend.tex",
            "cover_letters/cover_acme_backend.tex",
            "documents/cv/my_real_cv.pdf",
            "company_research/acme.json",
            ".env.local",
        ]
        errs = check_vn_community.check_tracked_personal_files(leaked)
        self.assertEqual(len(errs), len(leaked))

    def test_pii_pattern_scan_catches_personal_email_phone_and_secrets(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            doc = root / "docs" / "sample.md"
            doc.parent.mkdir(parents=True, exist_ok=True)
            doc.write_text("Contact: candidate@example.com | +84 900 000 000\n", encoding="utf-8")
            self.assertEqual(check_vn_community.check_pii_patterns(root, ["docs/sample.md"]), [])

            doc.write_text(
                "Email: real.person@gmail.com\nPhone: 0912345678\nKey: ghp_1234567890abcdefghij123456\n",
                encoding="utf-8",
            )
            errs = check_vn_community.check_pii_patterns(root, ["docs/sample.md"])
            self.assertEqual(len(errs), 3)


if __name__ == "__main__":
    unittest.main()
