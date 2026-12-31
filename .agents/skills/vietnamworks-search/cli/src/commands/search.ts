import { resolveLocationIds } from "../cities.ts"
import { formatTable, parseJobCard, stripInvisible, vnwPost, writeError, type VnwJobCard } from "../helpers.ts"

export interface SearchOptions {
  query: string
  location?: string
  jobage?: number
  page: number
  limit: number
  format: "json" | "table" | "plain"
}

export function isWithinDays(iso: string | null, maxDays: number, now = new Date()): boolean {
  if (!iso) return false
  const parsed = Date.parse(`${iso}T00:00:00Z`)
  if (Number.isNaN(parsed)) return false
  const cutoff = now.getTime() - maxDays * 86_400_000
  return parsed >= cutoff
}

export async function runSearch(opts: SearchOptions): Promise<number> {
  const filter: Array<{ field: string; value: string }> = []

  if (opts.location) {
    const { ids, unknown } = resolveLocationIds(opts.location)
    if (unknown.length > 0) {
      writeError(`Unknown VietnamWorks location(s): ${unknown.join(", ")}`, "BAD_LOCATION")
      return 1
    }
    if (ids.length > 0) {
      filter.push({ field: "workingLocations.cityId", value: ids.join(",") })
    }
  }

  const hitsPerPage = Math.max(20, opts.limit)
  const payload: Record<string, unknown> = {
    userId: 0,
    query: opts.query,
    filter,
    ranges: [],
    order: opts.jobage ? [{ field: "approvedOn", value: "desc" }] : [],
    hitsPerPage,
    page: opts.page - 1,
  }

  let data
  try {
    data = await vnwPost(payload)
  } catch (err) {
    writeError(err instanceof Error ? err.message : String(err), "FETCH_FAILED")
    return 1
  }

  const rawHits = data?.data ?? []
  let results: VnwJobCard[] = rawHits
    .map(parseJobCard)
    .filter((item): item is VnwJobCard => item !== null)

  if (opts.jobage !== undefined) {
    results = results.filter((job) => isWithinDays(job.date, opts.jobage!))
  }

  results = results.slice(0, opts.limit)

  const output = stripInvisible({
    meta: {
      count: results.length,
      total: data?.meta?.nbHits ?? results.length,
      page: opts.page,
      totalPages: data?.meta?.nbPages ?? 1,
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
        `${r.title} | ${r.company ?? "-"} | ${r.location ?? "-"} | ${r.salary ?? "-"} | ${r.date ?? "-"} | ${r.url}`,
      )
    }
  }
  return 0
}
