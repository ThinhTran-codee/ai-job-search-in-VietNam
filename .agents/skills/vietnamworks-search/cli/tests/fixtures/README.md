# Fixtures for `vietnamworks-search`

- `search-response.json`: Sanitized response matching the live schema observed from `POST https://ms.vietnamworks.com/job-search/v1.0/search` on 2026-12-31 (`meta.nbHits`, `data[].jobId`, `jobTitle`, `companyName`, `workingLocations`, `prettySalary`, `approvedOn`, `expiredOn`, `jobUrl`, `jobDescription`, `jobRequirement`, `benefits`, `skills`).
- All tests run strictly offline with `no-network.ts` or a local loopback fixture server; no test makes live requests to VietnamWorks.
