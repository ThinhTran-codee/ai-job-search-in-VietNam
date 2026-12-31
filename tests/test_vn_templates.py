"""Phase 1 regression tests for Vietnamese CV & Cover Letter templates.

Verifies:
1. Template manifest and file-layout compliance with `/add-template` (`templates/`).
2. Placeholder integrity (no real personal data committed in template skeletons).
3. Bundled Be Vietnam Pro font files and SIL OFL license presence.
4. End-to-end compilation, exact page counts, zero Overfull \\hbox on CVs,
   clean UTF-8 Vietnamese diacritic ATS extraction (no `(cid:*)` or U+FFFD),
   ASCII date-range compliance, cross-directory path resolution (compiling from
   `cv/` and `cover_letters/`), and zero regression on stock English templates.

Compilation tests skip gracefully when `xelatex` / `lualatex` or PDF text
extraction (`pypdf` / `pdftotext`) are unavailable in the test environment.
"""

from __future__ import annotations

import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

import verify_pdf  # noqa: E402

VN_CV_DIR = ROOT / "templates" / "cv" / "vn-moderncv"
VN_CL_DIR = ROOT / "templates" / "cover_letters" / "vn-cover"


def _has_pdf_extractor() -> bool:
    try:
        import pypdf  # noqa: F401
        return True
    except ImportError:
        return shutil.which("pdftotext") is not None


def _compile_tex(engine: str, tex_path: Path, workdir: Path) -> tuple[Path, str]:
    build_dir = workdir / "build"
    build_dir.mkdir(parents=True, exist_ok=True)
    proc = subprocess.run(
        [
            engine,
            "-interaction=nonstopmode",
            "-halt-on-error",
            "-output-directory=build",
            tex_path.name,
        ],
        cwd=str(workdir),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=120,
    )
    log_path = build_dir / f"{tex_path.stem}.log"
    log_text = log_path.read_text(encoding="utf-8", errors="replace") if log_path.is_file() else ""
    if proc.returncode != 0:
        tail = "\n".join(log_text.splitlines()[-30:])
        raise AssertionError(
            f"{engine} failed on {tex_path} (exit {proc.returncode}):\n{tail}\n{proc.stdout[-500:]}"
        )
    pdf_path = build_dir / f"{tex_path.stem}.pdf"
    if not pdf_path.is_file():
        raise AssertionError(f"{engine} did not produce {pdf_path}")
    return pdf_path, log_text


class VietnameseTemplateStructureTests(unittest.TestCase):
    """Offline structural, license, manifest, and placeholder checks."""

    def test_vn_cv_files_and_manifest(self) -> None:
        self.assertTrue((VN_CV_DIR / "template.tex").is_file())
        self.assertTrue((VN_CV_DIR / "TEMPLATE.md").is_file())
        self.assertTrue((VN_CV_DIR / "fonts" / "OFL.txt").is_file())
        for font in (
            "BeVietnamPro-Regular.ttf",
            "BeVietnamPro-Italic.ttf",
            "BeVietnamPro-Bold.ttf",
            "BeVietnamPro-BoldItalic.ttf",
        ):
            self.assertTrue((VN_CV_DIR / "fonts" / font).is_file(), f"missing {font}")

        manifest = (VN_CV_DIR / "TEMPLATE.md").read_text(encoding="utf-8")
        for marker in (
            "- **Type:** CV",
            "- **Source extension:** .tex",
            "- **Engine/toolchain:** xelatex",
            "- **Page limit:** 2 pages",
            "## Compile command",
            "## Style rules",
            "## Known pitfalls",
        ):
            self.assertIn(marker, manifest)

    def test_vn_cover_letter_files_and_manifest(self) -> None:
        self.assertTrue((VN_CL_DIR / "template.tex").is_file())
        self.assertTrue((VN_CL_DIR / "cover_vi.cls").is_file())
        self.assertTrue((VN_CL_DIR / "TEMPLATE.md").is_file())
        self.assertTrue((VN_CL_DIR / "fonts" / "OFL.txt").is_file())
        for font in (
            "BeVietnamPro-ExtraLight.ttf",
            "BeVietnamPro-Light.ttf",
            "BeVietnamPro-LightItalic.ttf",
            "BeVietnamPro-Regular.ttf",
            "BeVietnamPro-Italic.ttf",
            "BeVietnamPro-SemiBold.ttf",
            "BeVietnamPro-Bold.ttf",
        ):
            self.assertTrue((VN_CL_DIR / "fonts" / font).is_file(), f"missing {font}")

        manifest = (VN_CL_DIR / "TEMPLATE.md").read_text(encoding="utf-8")
        for marker in (
            "- **Type:** Cover letter",
            "- **Source extension:** .tex",
            "- **Engine/toolchain:** xelatex",
            "- **Page limit:** 1 page",
            "## Compile command",
            "## Style rules",
            "## Known pitfalls",
        ):
            self.assertIn(marker, manifest)

    def test_templates_preserve_placeholders_and_no_real_pii(self) -> None:
        cv_tex = (VN_CV_DIR / "template.tex").read_text(encoding="utf-8")
        cl_tex = (VN_CL_DIR / "template.tex").read_text(encoding="utf-8")

        self.assertIn("[Họ và tên đệm]", cv_tex)
        self.assertIn("[your.email@example.com]", cv_tex)
        self.assertIn("[HỌ VÀ TÊN]", cl_tex)
        self.assertIn("your.email@example.com", cl_tex)

        for name, text in (("vn-moderncv", cv_tex), ("vn-cover", cl_tex)):
            self.assertNotRegex(
                text,
                r"@[a-zA-Z0-9.-]*gmail\.com|@yahoo\.com|@outlook\.com",
                f"{name} must not contain personal emails",
            )
            self.assertNotRegex(
                text,
                r"(?:\+84|0)(?:3|5|7|8|9)\d{8}\b",
                f"{name} must not contain real Vietnamese phone numbers",
            )


@unittest.skipUnless(
    shutil.which("xelatex") and shutil.which("lualatex") and _has_pdf_extractor(),
    "requires xelatex, lualatex, and pypdf/pdftotext",
)
class VietnamesePdfCompilationTests(unittest.TestCase):
    """End-to-end compilation, ATS Unicode extraction, and English regression checks."""

    def test_vietnamese_cv_realistic_diacritics_and_cross_dir_compile(self) -> None:
        skeleton = (VN_CV_DIR / "template.tex").read_text(encoding="utf-8")
        filled = (
            skeleton
            .replace("[YOUR_NAME]", "Đặng Quốc Việt")
            .replace("[Họ và tên đệm]", "Đặng Quốc")
            .replace("[Tên]", "Việt")
            .replace("[Quận/Huyện, Tỉnh/Thành phố, Việt Nam]", "Quận Cầu Giấy, Hà Nội, Việt Nam")
            .replace("[+84 XXX XXX XXX]", "+84 900 000 000")
            .replace("[your.email@example.com]", "viet.dang@example.com")
            .replace("[https://linkedin.com/in/your-profile]", "https://linkedin.com/in/viet-dang-example")
            .replace("[https://github.com/your-username]", "https://github.com/viet-dang-example")
            .replace("[01/2023-Nay]", "01/2023-Nay")
            .replace("[06/2020-12/2022]", "06/2020-12/2022")
            .replace("[06/2018-05/2020]", "06/2018-05/2020")
            .replace("[2014-2018]", "2014-2018")
            .replace("[Chức danh công việc]", "Kỹ sư Phần mềm Cao cấp (Backend)")
            .replace("[Tên công ty]", "Công ty Cổ phần Công nghệ Mẫu Việt Nam")
            .replace("[Tỉnh/Thành phố]", "Hà Nội")
            .replace(
                "[Thành tích hoặc trách nhiệm 1 -- nêu cụ thể công nghệ sử dụng và số liệu đo lường được.]",
                "Thiết kế và tối ưu hóa hệ thống xử lý dữ liệu thời gian thực bằng Python và PostgreSQL, giảm 45\\% độ trễ phản hồi tại TP. Hồ Chí Minh và Đà Nẵng.",
            )
        )

        # Simulate /apply drafting directly inside cv/ so relative ../templates/ path is exercised.
        tmp_tex = ROOT / "cv" / "_test_vn_cv_regression.tex"
        build_dir = ROOT / "cv" / "build"
        try:
            tmp_tex.write_text(filled, encoding="utf-8")
            pdf_path, log_text = _compile_tex("xelatex", tmp_tex, ROOT / "cv")
            self.assertNotIn("Overfull \\hbox", log_text, "VN CV must not overflow text width")

            raw_text, pages, _ = verify_pdf.extract_text_layer(pdf_path)
            self.assertEqual(pages, 2, "VN CV must compile to exactly 2 pages")
            self.assertNotIn("(cid:", raw_text)
            self.assertNotIn("\ufffd", raw_text)
            self.assertEqual(verify_pdf.find_non_ascii_date_ranges(raw_text), [])

            normalized = verify_pdf.normalize_text(raw_text)
            for expected in (
                "Đặng Quốc Việt",
                "viet.dang@example.com",
                "linkedin.com/in/viet-dang-example",
                "github.com/viet-dang-example",
                "Năng lực chính",
                "Kinh nghiệm làm việc",
                "tối ưu hóa hệ thống xử lý dữ liệu",
                "TP. Hồ Chí Minh và Đà Nẵng",
                "Học vấn",
                "Người tham chiếu",
            ):
                self.assertIn(unicodedata.normalize("NFC", expected), normalized)

            # Reading order: sections appear in visual sequence
            order = [
                normalized.index("Năng lực chính"),
                normalized.index("Kinh nghiệm làm việc"),
                normalized.index("Dự án tiêu biểu"),
                normalized.index("Học vấn"),
                normalized.index("Người tham chiếu"),
            ]
            self.assertEqual(order, sorted(order), "ATS reading order must match visual section order")
        finally:
            tmp_tex.unlink(missing_ok=True)
            shutil.rmtree(build_dir, ignore_errors=True)

    def test_vietnamese_cover_letter_diacritics_and_cross_dir_compile(self) -> None:
        skeleton = (VN_CL_DIR / "template.tex").read_text(encoding="utf-8")
        filled = (
            skeleton
            .replace("[HỌ VÀ TÊN]", "Nguyễn Thị Phương Uyên")
            .replace("your.email@example.com", "uyen.nguyen@example.com")
            .replace("[+84 XXX XXX XXX]", "+84 900 000 001")
            .replace("[Tỉnh/Thành phố], ngày [DD] tháng [MM] năm [YYYY]", "TP. Hồ Chí Minh, ngày 31 tháng 12 năm 2026")
            .replace(
                "[Thành tích nổi bật 1]:",
                "Tối ưu hóa kiến trúc hệ thống:",
            )
            .replace(
                "[kết quả cụ thể gắn với số liệu, công nghệ hoặc quy mô thực tế.]",
                "Nâng cao độ ổn định và trải nghiệm người dùng cho nền tảng dữ liệu nội bộ tại Hà Nội và Đà Nẵng.",
            )
        )

        # Simulate /apply drafting directly inside cover_letters/
        tmp_tex = ROOT / "cover_letters" / "_test_vn_cl_regression.tex"
        build_dir = ROOT / "cover_letters" / "build"
        try:
            tmp_tex.write_text(filled, encoding="utf-8")
            pdf_path, _ = _compile_tex("xelatex", tmp_tex, ROOT / "cover_letters")

            raw_text, pages, _ = verify_pdf.extract_text_layer(pdf_path)
            self.assertEqual(pages, 1, "VN cover letter must compile to exactly 1 page")
            self.assertNotIn("(cid:", raw_text)
            self.assertNotIn("\ufffd", raw_text)

            normalized = verify_pdf.normalize_text(raw_text)
            for expected in (
                "Nguyễn Thị Phương Uyên",
                "uyen.nguyen@example.com",
                "TP. Hồ Chí Minh, ngày 31 tháng 12 năm 2026",
                "Kính gửi",
                "Tối ưu hóa kiến trúc hệ thống",
                "trải nghiệm người dùng",
                "Trân trọng,",
            ):
                self.assertIn(unicodedata.normalize("NFC", expected), normalized)
        finally:
            tmp_tex.unlink(missing_ok=True)
            shutil.rmtree(build_dir, ignore_errors=True)

    def test_stock_english_templates_regression(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            # Stock English CV
            cv_dir = tmp_path / "cv"
            cv_dir.mkdir()
            shutil.copy2(ROOT / "cv" / "main_example.tex", cv_dir / "main_example.tex")
            cv_pdf, cv_log = _compile_tex("lualatex", cv_dir / "main_example.tex", cv_dir)
            self.assertNotIn("Overfull \\hbox", cv_log)
            raw_cv, cv_pages, _ = verify_pdf.extract_text_layer(cv_pdf)
            self.assertEqual(cv_pages, 2)
            self.assertEqual(verify_pdf.find_non_ascii_date_ranges(raw_cv), [])
            self.assertIn("Professional Experience", verify_pdf.normalize_text(raw_cv))

            # Stock English Cover Letter
            cl_dir = tmp_path / "cover_letters"
            cl_dir.mkdir()
            shutil.copy2(ROOT / "cover_letters" / "cover_example.tex", cl_dir / "cover_example.tex")
            shutil.copy2(ROOT / "cover_letters" / "cover.cls", cl_dir / "cover.cls")
            shutil.copytree(ROOT / "cover_letters" / "OpenFonts", cl_dir / "OpenFonts")
            cl_pdf, _ = _compile_tex("xelatex", cl_dir / "cover_example.tex", cl_dir)
            raw_cl, cl_pages, _ = verify_pdf.extract_text_layer(cl_pdf)
            self.assertEqual(cl_pages, 1)
            self.assertIn("Dear [Hiring Manager / Team]", verify_pdf.normalize_text(raw_cl))


if __name__ == "__main__":
    unittest.main()
