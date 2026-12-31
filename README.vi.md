# AI Job Search — Phiên bản Cộng đồng Việt Nam 🇻🇳

Bản mở rộng cộng đồng dành cho thị trường việc làm **toàn quốc Việt Nam** dựa trên framework mã nguồn mở [ai-job-search-dev/ai-job-search](https://github.com/ai-job-search-dev/ai-job-search) (MIT).

- **Kiến trúc gốc tiếng Anh (English-first)** để đồng bộ sạch sẽ với upstream (`UPSTREAM_COMPATIBILITY.md`).
- **Hỗ trợ song ngữ Anh–Việt (Bilingual VI/EN):** trò chuyện với AI bằng tiếng Việt hoặc tiếng Anh, xuất CV (2 trang) và Cover Letter (1 trang) chuẩn Unicode tiếng Việt hoặc tiếng Anh, cùng email/tin nhắn ứng tuyển tự nhiên.
- **Toàn quốc theo thiết kế:** không khóa cứng một thành phố, ngành nghề hay cấp độ kinh nghiệm; hỗ trợ đủ **63 tỉnh/thành** trong cấu hình và dữ liệu tham chiếu (ưu tiên triển khai đợt đầu cho nhóm IT/Tech và toàn quốc qua VietnamWorks).

> **Tài liệu chính bằng tiếng Anh:** [README.md](README.md) · **Ma trận cổng việc làm:** [docs/PORTAL_SUPPORT_MATRIX.md](docs/PORTAL_SUPPORT_MATRIX.md) · **Ngữ cảnh thị trường VN:** [.vietnam/README.md](.vietnam/README.md)

---

## ⚠️ Quan trọng về Quyền riêng tư & Bảo mật

**Không bao giờ điền hồ sơ cá nhân (`/setup`) rồi push lên một bản fork công khai (public).** GitHub không cho phép đổi fork từ public sang private, và `/setup` ghi họ tên, email, số điện thoại, kinh nghiệm của bạn vào các file được Git theo dõi.

### 1. Tạo bản sao Private để dùng cá nhân

```bash
git clone https://github.com/ThinhTran-codee/ai-job-search-in-VietNam.git my-job-search
cd my-job-search
git remote rename origin upstream
# Tạo repo PRIVATE trên GitHub rồi nối làm origin mới:
git remote add origin https://github.com/<your-username>/my-job-search.git
git push -u origin master
```

*(Workflow bảo vệ placeholder của bản cộng đồng tự động bỏ qua trên repo private cá nhân của bạn.)*

### 2. Nếu bạn muốn đóng góp cho bản cộng đồng

Fork repo này như bình thường, **không chạy `/setup` với dữ liệu thật**, và chạy `python tools/check_vn_community.py` trước khi `git push`.

---

## Cài đặt môi trường

| Công cụ | Mục đích | Hướng dẫn nhanh |
|---|---|---|
| **Python 3.10+** & **[uv](https://docs.astral.sh/uv/)** | Chạy các công cụ trong `tools/` và `salary_lookup.py` | `uv --version` |
| **[Bun](https://bun.sh)** (`1.5.0`, khớp `.bun-version`) | Chạy các portal CLI trong `.agents/skills/` | Windows: `irm https://bun.sh/install.ps1 \| iex` · macOS/Linux: `curl -fsSL https://bun.sh/install \| bash` |
| **LaTeX** (`xelatex` + `lualatex`) | Biên dịch CV & Cover Letter sang PDF | Windows: **TinyTeX** hoặc **Basic MiKTeX**; macOS/Linux: **TinyTeX** (xem [SETUP.md](SETUP.md)) |
| **pypdf** *(khuyến nghị)* | Kiểm tra lớp chữ ATS (`verify_pdf.py`) | `uv run --locked --extra pdf ...` hoặc `pip install pypdf` |

Cài đặt dev types cho tất cả portal CLI đã có:

```bash
python tools/install_portal_clis.py
```

---

## Các cổng việc làm Việt Nam (Phase 2 — Đợt 1)

Nguyên tắc tuân thủ tuyệt đối: **không vượt Cloudflare/WAF, CAPTCHA, màn hình đăng nhập hay `robots.txt`**. Không tự động nộp đơn ứng tuyển thay người dùng.

| Cổng việc làm | Phạm vi | Trạng thái | Ghi chú |
|---|---|---|---|
| **VietnamWorks** (`vietnamworks-search`) | Toàn quốc (**63+ tỉnh/thành**, IT & đa ngành) | **CLI sẵn sàng** | Dùng JSON search API công khai, lọc nhiều tỉnh/thành (`Hà Nội, HCM, Đà Nẵng...`), lọc `--jobage` phía client |
| **ITviec** (`itviec-search`) | IT/Tech (Hà Nội, TP.HCM, Đà Nẵng, Khác) | **CLI sẵn sàng** | SSR HTML + Schema.org JSON-LD; **truy vấn live cần IP Việt Nam** (Cloudflare GeoIP); bộ test chạy 100% offline |
| **LinkedIn VN** (`linkedin-search`) | Toàn cầu & Việt Nam | **CLI sẵn sàng** | Kéo chuẩn từ `community-portals` (lọc `"Hanoi, Vietnam"`, `"Ho Chi Minh City, Vietnam"`, `"Da Nang, Vietnam"`) |
| **TopCV** | Toàn quốc | **WebSearch fallback** | Cloudflare HTTP 403 WAF — không scrape trực tiếp |
| **TopDev** | IT/Tech | **WebSearch fallback** | Cloudflare HTTP 503 — không scrape trực tiếp |
| **Glints** | Đông Nam Á / VN | **WebSearch fallback** | `robots.txt` chặn URL explore — không scrape trực tiếp |
| **CareerViet** | Toàn quốc | **Đợt 2 / Fallback** | Chờ xác minh tuân thủ trang chi tiết trước khi quyết định CLI |

Chi tiết kỹ thuật xem tại [docs/PORTAL_SUPPORT_MATRIX.md](docs/PORTAL_SUPPORT_MATRIX.md).

---

## Tạo CV & Cover Letter Tiếng Việt / Tiếng Anh

Bản Việt Nam đăng ký sẵn 2 template chuẩn extension point `/add-template` trong thư mục `templates/` (sử dụng bộ font **Be Vietnam Pro — SIL OFL** kèm `Kerning=Off` giúp chữ tiếng Việt có dấu hiển thị sắc nét và không bị tách từ khi hệ thống ATS trích xuất):

- **CV tiếng Việt (2 trang, `xelatex`):** `templates/cv/vn-moderncv/`
- **Cover Letter tiếng Việt (1 trang, `xelatex`):** `templates/cover_letters/vn-cover/`
- **Bản tiếng Anh gốc:** giữ nguyên 100% tại `cv/main_example.tex` và `cover_letters/cover_example.tex`.

Chuyển đổi nhanh ngay trong AI agent:

```text
/add-template --list               # Xem danh sách template
/add-template --use vn-moderncv    # Kích hoạt CV tiếng Việt
/add-template --use vn-cover       # Kích hoạt Cover Letter tiếng Việt
/add-template --use default        # Quay về mẫu tiếng Anh gốc
```

---

## Lớp ngữ cảnh thị trường & Dữ liệu lương Việt Nam (`.vietnam/`)

- **Đánh giá JD & Deal-breakers VN ([.vietnam/evaluation/vn-job-evaluation.md](.vietnam/evaluation/vn-job-evaluation.md)):** giữ nguyên khung điểm `30/25/15/30` và 2 Gate của upstream; bổ sung phân biệt rõ `Must-have` / `Nice-to-have` / `Evidence` / `Unknown`, kiểm tra Gross/Net, tháng lương 13, BHXH full lương vs mức cơ bản, lịch làm thứ Bảy, đánh giá quãng đường cấp quận/huyện, kênh review công ty VN (ITviec Reviews, ReviewCongTy, Anphabe, tra cứu MST) và cách liên hệ HR phù hợp văn hóa VN.
- **Văn phong tiếng Việt ([.vietnam/context/vn-writing-style.md](.vietnam/context/vn-writing-style.md)):** tránh dịch word-by-word từ tiếng Anh, giữ nguyên thuật ngữ kỹ thuật, kèm mẫu email ứng tuyển ngắn và tin nhắn follow-up.
- **Tra cứu lương (`salary_lookup.py`):** hỗ trợ tên công ty tiếng Việt (`đ`→`d`, `Công ty TNHH`, `Cổ phần`, `JSC`, `Việt Nam` — không làm thay đổi tên công ty gốc), bí danh thành phố (`TP.HCM`/`HCM`/`HCMC`/`Sài Gòn`, `Hà Nội`/`HN`, `Đà Nẵng`), và chuẩn metadata có nguồn gốc & ngày cập nhật ([.vietnam/reference/vn-salary-guide.md](.vietnam/reference/vn-salary-guide.md)).

---

## Chạy bộ kiểm thử & Đóng góp

Trước khi mở Pull Request, chạy đầy đủ các kiểm tra sau:

```bash
# 1. Lint, security guards và community PII/placeholder guards
uv run --locked tools/lint_skills.py
uv run --locked tools/security_guards.py
python tools/check_vn_community.py

# 2. Unit tests Python (gồm PDF/ATS tiếng Việt nếu có LaTeX)
uv run --locked --extra pdf python -m unittest tests/test_vn_templates.py tests/test_vn_market_intelligence.py tests/test_vn_community_guards.py -v

# 3. Typecheck và offline tests cho từng portal CLI
cd .agents/skills/vietnamworks-search/cli && bun run typecheck && bun test
cd ../../itviec-search/cli && bun run typecheck && bun test
cd ../../linkedin-search/cli && bun run typecheck && bun test
```

Xem thêm [CONTRIBUTING.md](CONTRIBUTING.md), [docs/ARCHITECTURE_AUDIT.md](docs/ARCHITECTURE_AUDIT.md), và [UPSTREAM_COMPATIBILITY.md](UPSTREAM_COMPATIBILITY.md).
