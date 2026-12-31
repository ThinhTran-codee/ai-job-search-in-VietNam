import { BASE_URL, htmlFetch, normalizeSlug, parseJobDetail, stripInvisible, writeError } from "../helpers.ts"

export interface DetailOptions {
  target: string
  format: "json" | "plain"
}

export async function runDetail(opts: DetailOptions): Promise<number> {
  const slug = normalizeSlug(opts.target)
  if (!slug) {
    writeError(`Invalid ITviec job slug or URL: ${opts.target}`, "BAD_ID")
    return 1
  }

  let html: string
  try {
    html = await htmlFetch(`${BASE_URL}/it-jobs/${slug}`)
  } catch (err) {
    writeError(err instanceof Error ? err.message : String(err), "FETCH_FAILED")
    return 1
  }

  if (!html) {
    writeError(`Job not found: ${slug}`, "NOT_FOUND")
    return 1
  }

  const detail = parseJobDetail(html, slug)
  if (!detail) {
    writeError(`Could not parse JobPosting JSON-LD for: ${slug}`, "PARSE_FAILED")
    return 1
  }

  const clean = stripInvisible(detail)
  if (opts.format === "json") {
    console.log(JSON.stringify(clean, null, 2))
    return 0
  }

  const lines: string[] = [
    clean.title,
    `Company: ${clean.company ?? "-"}`,
    `Location: ${clean.location ?? "-"}`,
    ...(clean.addresses.length ? [`Address: ${clean.addresses.join(" | ")}`] : []),
    `Employment: ${clean.employmentType ?? "-"}`,
    ...(clean.salary ? [`Salary: ${clean.salary}`] : []),
    `Posted: ${clean.date ?? "-"}`,
    `Deadline: ${clean.deadline ?? "-"}`,
    `URL: ${clean.url}`,
  ]
  if (clean.skills.length) lines.push(`Skills: ${clean.skills.join(", ")}`)
  if (clean.benefits) lines.push("", "Benefits:", clean.benefits)
  if (clean.description) lines.push("", "Description:", clean.description)

  console.log(lines.join("\n"))
  return 0
}
