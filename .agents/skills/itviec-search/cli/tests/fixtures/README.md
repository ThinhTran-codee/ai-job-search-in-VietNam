# Fixtures for `itviec-search`

- `search.html`: Sanitized job-card markup matching live anchors observed from `https://itviec.com/it-jobs/python` on 2026-12-31 (`data-search--job-selection-job-slug-value`, `data-search--job-selection-target='jobTitle'`, company link, relative `Posted ... ago`, workplace mode, city `title`, skill tags).
- `detail.html`: Sanitized Schema.org `JobPosting` JSON-LD block matching `https://itviec.com/it-jobs/<slug>` on 2026-12-31.
- All tests run 100% offline with `no-network.ts` or a loopback fixture server so CI works from any region without contacting ITviec.
