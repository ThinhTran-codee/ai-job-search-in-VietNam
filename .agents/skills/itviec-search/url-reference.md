# ITviec URL & Parsing Reference

**Verified date:** 2026-12-31
**robots.txt status:** `User-Agent: * Allow: /` (only `/subscriptions/new` disallowed).

## Search Endpoint

- **URL:** `GET https://itviec.com/it-jobs[/<keyword-slug>][/<city-slug>][?page=N]`
- **Headers:** honest `User-Agent: Mozilla/5.0 (compatible; itviec-search-cli/1.0)`
- **Response:** Server-rendered HTML, ~20 job cards per page. HTTP 404 when no jobs match the slug.

### City Slugs

| Input / Aliases | URL Slug |
|---|---|
| Hà Nội, Ha Noi, Hanoi, HN | `ha-noi` |
| TP. Hồ Chí Minh, Ho Chi Minh, HCM, HCMC, Saigon | `ho-chi-minh-hcm` |
| Đà Nẵng, Da Nang, DN | `da-nang` |
| Others, Khác | `others` |
| Vietnam, Việt Nam (nationwide) | *(omitted)* |

### Job Card HTML Anchors

Each card is split on `data-search--job-selection-job-slug-value=` so one malformed card cannot break the rest:

| Field | Anchor |
|---|---|
| `id` (slug) | `data-search--job-selection-job-slug-value='<slug>'` |
| `title` | `<h3 ... data-search--job-selection-target='jobTitle' ...> ... </h3>` |
| `company` | `<a ... class="text-rich-grey" href="/companies/...">` |
| `postedAgo` / `date` | `Posted <n> <unit> ago` inside card `<span class='small-text text-dark-grey'>` |
| `workplace` | `<div class='text-rich-grey flex-shrink-0'>(At office\|Hybrid\|Remote)</div>` |
| `location` | `<div class='text-rich-grey text-truncate ...' title='<city>'>` |
| `skills` | `<a ... data-responsive-tag-list-target="tag">...</a>` |
| `url` | Rebuilt cleanly as `https://itviec.com/it-jobs/<slug>` (tracking query params stripped) |

## Detail Endpoint

- **URL:** `GET https://itviec.com/it-jobs/<slug>`
- **Response:** HTML containing `<script type="application/ld+json">` with `@type: "JobPosting"`:
  - `title`, `hiringOrganization.name`, `datePosted`, `validThrough`, `employmentType`
  - `jobLocation[].address` (`streetAddress`, `addressLocality`, `addressRegion` — `"Not Available"` dropped)
  - `skills` (comma-separated string), `jobBenefits`, `baseSalary`
  - `description` (HTML passed through `visibleHtml` + `htmlToText` + `stripInvisible`)

## Access Notes

- Cloudflare GeoIP may return HTTP 403 from non-Vietnam IPs. Never bypass Cloudflare; rely on offline fixtures in CI and Vietnam IP for live runs.
