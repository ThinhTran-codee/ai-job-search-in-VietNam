import {
  buildSearchUrl,
  formatTable,
  htmlFetch,
  parseJobCards,
  resolveCitySlug,
  stripInvisible,
  writeError,
} from "../helpers.ts"

export interface SearchOptions {
  query: string
  location?: string
  jobage?: number
  page: number
  limit: number
  format: "json" | "table" | "plain"
}

export async function runSearch(opts: SearchOptions): Promise<number> {
  let citySlug = ""
  if (opts.location) {
    const resolved = resolveCitySlug(opts.location)
    if (resolved === null) {
      writeError(
        `Unsupported ITviec location: ${opts.location}. Supported: Ha Noi, Ho Chi Minh, Da Nang, Others, or Vietnam.`,
        "BAD_LOCATION",
      )
      return 1
    }
    citySlug = resolved
  }

  const url = buildSearchUrl(opts.query, citySlug, opts.page)
  let html: string
  try {
    html = await htmlFetch(url)
  } catch (err) {
    writeError(err instanceof Error ? err.message : String(err), "FETCH_FAILED")
    return 1
  }

  let results = html ? parseJobCards(html) : []

  if (opts.jobage !== undefined) {
    results = results.filter((job) => job.postedDaysAgo !== null && job.postedDaysAgo <= opts.jobage!)
  }

  results = results.slice(0, opts.limit)

  const output = stripInvisible({
    meta: {
      count: results.length,
      page: opts.page,
    },
    results,
  })

  if (opts.format === "json") {
    console.log(JSON.stringify(output, null, 2))
  } else if (opts.format === "table") {
    console.log(formatTable(output.results))
  } else {
    for (const r of output.results) {
      console.log(
        `${r.title} | ${r.company ?? "-"} | ${r.location ?? "-"} | ${r.workplace ?? "-"} | ${r.date ?? "-"} | ${r.url}`,
      )
    }
  }
  return 0
}
