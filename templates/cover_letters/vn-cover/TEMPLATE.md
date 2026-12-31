# Template: vn-cover

- **Type:** Cover letter
- **Source extension:** .tex
- **Engine/toolchain:** xelatex
- **Page limit:** 1 page
- **Fonts:** Be Vietnam Pro (SIL OFL, bundled in `fonts/`, auto-resolved from both `templates/cover_letters/vn-cover/` and `cover_letters/`)
- **Class/packages:** `cover_vi.cls` (bundled alongside this manifest), `fontspec`, `geometry`, `hyperref`, `xcolor`, `titlesec`, `textpos`, `fancyhdr`, `cite`

## Compile command

    cd <output dir> && rm -f <file>.pdf && mkdir -p build && xelatex -interaction=nonstopmode -halt-on-error -output-directory=build <file>.tex && mv build/<file>.pdf ./

## Style rules

- **Vietnamese typography & diacritics:** Replaces upstream `cover.cls` Lato/Raleway fonts (which lack Vietnamese glyphs) with bundled **Be Vietnam Pro (SIL OFL)** while preserving the clean visual proportions of `cover.cls`.
- **Natural Vietnamese tone:** Direct, confident, forward-looking ("Kính gửi ... / Trân trọng,"), avoiding stiff translated English phrasing or clichés. Keep technical terms and product names in English where standard in Vietnam.
- **Date format:** Vietnamese date line (`[Tỉnh/Thành phố], ngày [DD] tháng [MM] năm [YYYY]`).
- **Bullet lists:** Always close `\lettercontent{}` before any list and wrap `\begin{tightemize}...\end{tightemize}` (or `itemize`) inside `{\vnbulletfont ... \par}` followed by `\vspace{8pt}` so bullets match the body font exactly.
- **Page budget:** Hard limit of **1 page** with signature block fully visible.
- **Stock English template untouched:** To switch back to the stock English `cover.cls` template, run `/add-template --use default`.

## Known pitfalls

- **Must compile with `xelatex`** (requires `fontspec` and matches upstream `cover.cls` engine).
- **Never put `\begin{itemize}` inside `\lettercontent{}`:** `\lettercontent{}` appends `\\`, which fails with `! LaTeX Error: There's no line here to end.` on `\end{itemize}`. Always place lists outside `\lettercontent{}` wrapped in `{\vnbulletfont ... \par}`.
- **Never put a trailing `\\` inside `\closing{}`:** `cover_vi.cls` already appends its own line breaks.
- **Class path resolution:** `template.tex` checks `\IfFileExists{cover_vi.cls}` first and falls back to `../templates/cover_letters/vn-cover/cover_vi`, so drafts in `cover_letters/` compile without copying `.cls` or font files.
