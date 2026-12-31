#!/usr/bin/env python3
"""Community repository integrity & privacy guards for ai-job-search-in-VietNam.

Run locally before pushing or in CI (`.github/workflows/vn-community-guards.yml`):
    python tools/check_vn_community.py

Checks:
1. Placeholder integrity — upstream and Vietnamese template skeletons must keep
   their `[PLACEHOLDER]` tokens so personal profile data is never committed to
   the public community repo.
2. Tracked personal-data guard — fails if `git ls-files` contains force-added
   personal files (tracker CSV, salary_data.json, seen_jobs.json, personal
   documents, generated CVs/cover letters, company_research cache, .env files).
3. PII & secret pattern guard — scans tracked template, profile, skill, and doc
   files for real personal email addresses, Vietnamese mobile phone numbers
   (outside synthetic test ranges), and API secrets.

Stdlib only. Exit 0 on success, 1 with a failure list otherwise.
"""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

REQUIRED_PLACEHOLDERS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("CLAUDE.md", ("[YOUR_NAME]",)),
    ("cv/main_example.tex", (r"\name{[First]}{[Last]}", r"\email{[your.email@example.com]}")),
    ("cover_letters/cover_example.tex", ("[YOUR NAME]", "your.email@example.com")),
    (".claude/skills/job-application-assistant/01-candidate-profile.md", ("[YOUR_EMAIL]",)),
    (".claude/skills/job-application-assistant/04-job-evaluation.md", ("[YOUR_PRIMARY_SKILLS]",)),
    (
        "templates/cv/vn-moderncv/template.tex",
        ("[Họ và tên đệm]", "[Tên]", "[your.email@example.com]"),
    ),
    (
        "templates/cover_letters/vn-cover/template.tex",
        ("[HỌ VÀ TÊN]", "your.email@example.com"),
    ),
)

# Paths that must NEVER appear in `git ls-files` on the public community repo.
FORBIDDEN_TRACKED_EXACT = frozenset(
    {
        "job_search_tracker.csv",
        "salary_data.json",
        ".claude/settings.local.json",
        ".env",
    }
)

FORBIDDEN_TRACKED_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"(^|/)seen_jobs\.json(\.bak-.*)?$"), "scraper history must stay untracked"),
    (re.compile(r"(^|/)notion_sync\.json$"), "notion sync state must stay untracked"),
    (re.compile(r"^\.env\..+"), "environment secret file must stay untracked"),
    (re.compile(r"^gmail_sync/"), "gmail_sync state must stay untracked"),
    (re.compile(r"^reports/"), "generated personal reports must stay untracked"),
    (re.compile(r"^company_research/.+\.json$"), "company_research cache must stay untracked"),
    (
        re.compile(r"^cv/main_(?!example\.tex$).+"),
        "tailored personal CV must stay untracked",
    ),
    (
        re.compile(r"^cover_letters/[Cc]over_(?!example\.tex$).+"),
        "tailored personal cover letter must stay untracked",
    ),
    (
        re.compile(
            r"^documents/(?:cv|linkedin|diplomas|references|projects|applications|postings|interview)/(?!\.gitkeep$).+"
        ),
        "personal documents/ content must stay untracked",
    ),
)

# Scan scope for PII / secret leaks (excludes binary assets and unit-test fixtures).
PII_SCAN_PREFIXES = (
    "CLAUDE.md",
    "AGENTS.md",
    "README.md",
    "README.vi.md",
    "UPSTREAM_COMPATIBILITY.md",
    "docs/",
    ".vietnam/",
    "templates/",
    "cv/",
    "cover_letters/",
    ".claude/skills/",
    ".claude/commands/",
)

PERSONAL_EMAIL_RE = re.compile(
    r"\b[a-zA-Z0-9._%+-]+@(?:gmail\.com|yahoo\.com|outlook\.com|hotmail\.com|icloud\.com)\b",
    re.IGNORECASE,
)
# Upstream's intentionally published public story-submission inbox in .claude/commands/story.md.
ALLOWED_PUBLIC_EMAILS = frozenset({"madslorentzen17@gmail.com"})
# Real VN mobile numbers (10 digits: 03/05/07/08/09 + 8 digits, or +84 + 9 digits).
# Synthetic test/example prefixes 0900 / +84 900 are explicitly ignored.
VN_PHONE_RE = re.compile(
    r"(?<!\d)(?:\+84[\s.-]?|0)(?:3|5|7|8|9)(?!00[\s.-]?000)\d[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)"
)
SECRET_TOKEN_RE = re.compile(
    r"\b(?:sk-ant-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16})\b"
)


def check_placeholders(root: Path = ROOT) -> list[str]:
    errors: list[str] = []
    for rel, tokens in REQUIRED_PLACEHOLDERS:
        path = root / rel
        if not path.is_file():
            errors.append(f"placeholder: missing required template file {rel}")
            continue
        text = path.read_text(encoding="utf-8")
        for token in tokens:
            if token not in text:
                errors.append(
                    f"placeholder: {rel} missing token {token!r} — personal data may have been committed"
                )
    return errors


def list_tracked_files(root: Path = ROOT) -> list[str]:
    proc = subprocess.run(
        ["git", "ls-files"],
        cwd=str(root),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if proc.returncode != 0:
        return []
    return [line.strip().replace("\\", "/") for line in proc.stdout.splitlines() if line.strip()]


def check_tracked_personal_files(tracked: list[str]) -> list[str]:
    errors: list[str] = []
    for rel in tracked:
        if rel in FORBIDDEN_TRACKED_EXACT:
            errors.append(f"tracked-pii: {rel} must not be tracked in a public community repo")
            continue
        for pat, reason in FORBIDDEN_TRACKED_PATTERNS:
            if pat.search(rel):
                errors.append(f"tracked-pii: {rel} ({reason})")
                break
    return errors


def _in_pii_scan_scope(rel: str) -> bool:
    if rel.endswith((".ttf", ".otf", ".png", ".jpg", ".jpeg", ".gif", ".svg", ".pdf")):
        return False
    return any(rel == prefix or rel.startswith(prefix) for prefix in PII_SCAN_PREFIXES)


def check_pii_patterns(root: Path = ROOT, tracked: list[str] | None = None) -> list[str]:
    errors: list[str] = []
    files = tracked if tracked is not None else list_tracked_files(root)
    for rel in files:
        if not _in_pii_scan_scope(rel):
            continue
        path = root / rel
        if not path.is_file():
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        leaked_emails = [
            m.group(0)
            for m in PERSONAL_EMAIL_RE.finditer(text)
            if m.group(0).lower() not in ALLOWED_PUBLIC_EMAILS
        ]
        if leaked_emails:
            errors.append(f"pii-scan: personal email address pattern found in {rel}")
        if VN_PHONE_RE.search(text):
            errors.append(f"pii-scan: Vietnamese phone number pattern found in {rel}")
        if SECRET_TOKEN_RE.search(text):
            errors.append(f"pii-scan: API/token secret pattern found in {rel}")
    return errors


def run_all_checks(root: Path = ROOT, tracked: list[str] | None = None) -> list[str]:
    files = tracked if tracked is not None else list_tracked_files(root)
    errors: list[str] = []
    errors.extend(check_placeholders(root))
    errors.extend(check_tracked_personal_files(files))
    errors.extend(check_pii_patterns(root, files))
    return errors


def main() -> int:
    errors = run_all_checks(ROOT)
    if errors:
        print(f"check_vn_community: {len(errors)} failure(s)", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1
    print(
        f"check_vn_community: OK ({len(REQUIRED_PLACEHOLDERS)} template files verified, "
        "no tracked personal data or PII patterns)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
