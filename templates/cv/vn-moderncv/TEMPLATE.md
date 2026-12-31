# Template: vn-moderncv

- **Type:** CV
- **Source extension:** .tex
- **Engine/toolchain:** xelatex
- **Page limit:** 2 pages
- **Fonts:** Be Vietnam Pro (SIL OFL, bundled in `fonts/`, auto-resolved from both `templates/cv/vn-moderncv/` and `cv/`)
- **Class/packages:** `moderncv` (banking style, blue color), `fontspec`, `geometry`, `import`, `needspace`

## Compile command

    cd <output dir> && rm -f <file>.pdf && mkdir -p build && xelatex -interaction=nonstopmode -halt-on-error -output-directory=build <file>.tex && mv build/<file>.pdf ./

## Style rules

- **Vietnamese typography & diacritics:** Always uses bundled **Be Vietnam Pro** via `fontspec` so Vietnamese double-diacritics (`ệ`, `ộ`, `ử`, `ữ`, `đ`/`Đ`) render cleanly and extract accurately as NFC UTF-8 for ATS parsers.
- **Name order:** Vietnamese order `\name{<Họ và tên đệm>}{<Tên>}` (e.g. `\name{Nguyễn Văn}{An}`).
- **Section headings:** Natural Vietnamese (`Năng lực chính`, `Kinh nghiệm làm việc`, `Dự án tiêu biểu`, `Học vấn`, `Chứng chỉ`, `Ngoại ngữ`, `Giải thưởng`, `Người tham chiếu`). Keep technical terms, frameworks, product names, and standard English job titles untouched where natural in the Vietnamese market.
- **Date ranges (ATS rule):** Always use a single ASCII hyphen `-` in `\cventry` date fields (`01/2023-Nay`, `2020-2022`), never LaTeX `--`, so `tools/verify_pdf.py --ascii-dates` passes cleanly.
- **Contact URLs:** Print LinkedIn and GitHub URLs as literal text via `\nolinkurl{...}`, one URL per row inside `\extrainfo`.
- **Page budget:** Hard limit of **2 pages** with no orphaned `\cventry` titles (`\needspace{5\baselineskip}` before entries) and zero `Overfull \hbox` warnings.
- **Stock English template untouched:** To switch back to the stock English template, run `/add-template --use default`.

## Known pitfalls

- **Must compile with `xelatex`** (not `pdflatex` or `lualatex` when drafting into `cv/`): `fontspec` loads the bundled `.ttf` files via relative path `../templates/cv/vn-moderncv/fonts/`. Under TeX Live's default `openin_any = p`, `lualatex`'s PDF backend blocks font embedding from `../` paths (even though it works inside `templates/cv/vn-moderncv/`), whereas `xelatex` resolves both locations cleanly across Windows, macOS, and Linux without copying fonts.
- **Empty `\address` line breaks compile:** If omitting an address, delete the entire `\address{...}{}{}` line rather than leaving empty braces.
- **Windows PowerShell users:** If running the compile command outside Git Bash, create `build/` first and move `build\<file>.pdf` to `.\` using PowerShell equivalents, or run inside Git Bash as `/apply` does.
