import { normalizeId, parseJobDetail, stripInvisible, vnwPost, writeError } from "../helpers.ts"

export interface DetailOptions {
  target: string
  format: "json" | "plain"
}

export async function runDetail(opts: DetailOptions): Promise<number> {
  const id = normalizeId(opts.target)
  if (!id) {
    writeError(`Invalid VietnamWorks job ID or URL: ${opts.target}`, "BAD_ID")
    return 1
  }

  let data
  try {
    data = await vnwPost({
      userId: 0,
      query: "",
      filter: [{ field: "jobId", value: id }],
      ranges: [],
      order: [],
      hitsPerPage: 1,
      page: 0,
    })
  } catch (err) {
    writeError(err instanceof Error ? err.message : String(err), "FETCH_FAILED")
    return 1
  }

  const raw = data?.data?.[0]
  if (!raw) {
    writeError(`Job not found: ${id}`, "NOT_FOUND")
    return 1
  }

  const detail = parseJobDetail(raw)
  if (!detail) {
    writeError(`Could not parse job detail: ${id}`, "PARSE_FAILED")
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
    `Salary: ${clean.salary ?? "-"}`,
    `Level: ${clean.level ?? "-"}`,
    `Posted: ${clean.date ?? "-"}`,
    `Deadline: ${clean.deadline ?? "-"}`,
    `URL: ${clean.url}`,
  ]
  if (clean.skills.length) lines.push(`Skills: ${clean.skills.join(", ")}`)
  if (clean.benefits.length) {
    lines.push("", "Benefits:", ...clean.benefits.map((b) => `- ${b}`))
  }
  if (clean.description) {
    lines.push("", "Description:", clean.description)
  }
  if (clean.requirements) {
    lines.push("", "Requirements:", clean.requirements)
  }
  console.log(lines.join("\n"))
  return 0
}
