# VietnamWorks URL & API Reference

**Verified date:** 2026-12-31
**robots.txt status:** Public search and job listing endpoints are permitted (`Disallow` applies to `/my-profile`, `/ho-so/`, `/login`, `/dang-nhap/`, `/apply`, `/jobseekers/ajax.php`).

## Search & Detail Endpoint

- **URL:** `POST https://ms.vietnamworks.com/job-search/v1.0/search`
- **Headers:** `Content-Type: application/json`, `Accept: application/json`, honest `User-Agent: Mozilla/5.0 (compatible; vietnamworks-search-cli/1.0)`
- **Auth:** None (public endpoint backing `https://www.vietnamworks.com/viec-lam`)

### Request Body

```json
{
  "userId": 0,
  "query": "data engineer",
  "filter": [{ "field": "workingLocations.cityId", "value": "24,29" }],
  "ranges": [],
  "order": [{ "field": "approvedOn", "value": "desc" }],
  "hitsPerPage": 20,
  "page": 0
}
```

| Field | Notes |
|---|---|
| `query` | Plain keyword string; quotes are ignored; `OR` is treated literally (returns 0 hits). |
| `filter` | `workingLocations.cityId` accepts a single comma-separated string of city IDs (OR semantics). For `detail`, pass `[{ "field": "jobId", "value": "<id>" }]` with `query: ""`. |
| `ranges` | Server ignores date ranges on `approvedOn`, so `--jobage` filters client-side. |
| `order` | `[{"field": "approvedOn", "value": "desc"}]` for newest-first; `[]` for relevance. |
| `page` | 0-indexed integer (`--page 1` maps to `page: 0`). |

### Response Schema

```json
{
  "meta": {
    "code": 200,
    "message": "Success",
    "nbHits": 78,
    "page": 0,
    "nbPages": 4,
    "hitsPerPage": 20
  },
  "data": [ ... ]
}
```

| CLI Field | API Field |
|---|---|
| `id` | `String(hit.jobId)` |
| `title` | `hit.jobTitle` |
| `company` | `hit.companyName` |
| `location` | Deduplicated `hit.workingLocations[].cityNameVI` (fallback `cityName`) joined by `, ` |
| `date` | First 10 chars (`YYYY-MM-DD`) of `hit.approvedOn` (fallback `hit.createdOn`) |
| `deadline` | First 10 chars (`YYYY-MM-DD`) of `hit.expiredOn` |
| `salary` | `hit.prettySalary` (fallback `salaryMin`/`salaryMax`/`salaryCurrency`) |
| `level` | `hit.jobLevel` / `hit.jobLevelVI` |
| `url` | `hit.jobUrl` with query string stripped |
| `description` | `hit.jobDescription` (HTML -> cleaned text via `visibleHtml` + `stripInvisible`) |
| `requirements` | `hit.jobRequirement` (HTML -> cleaned text via `visibleHtml` + `stripInvisible`) |
| `benefits` | `hit.benefits[]` (`benefitNameVI` / `benefitName` + `benefitValue`) |
| `skills` | `hit.skills[].skillName` |

## City IDs

Extracted from `props.pageProps.metaCities.idBased` in `https://www.vietnamworks.com/viec-lam?q=python` (66 entries: 63 provinces/cities plus `66` Other, `70` International, `71` Mekong Delta). Key IDs: `24` Hà Nội, `29` Hồ Chí Minh, `17` Đà Nẵng, `28` Hải Phòng, `15` Cần Thơ, `11` Bình Dương, `19` Đồng Nai, `7` Bắc Ninh. Complete map lives in `cli/src/cities.ts`.
