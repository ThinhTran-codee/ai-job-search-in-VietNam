export const API_URL = "https://ms.vietnamworks.com/job-search/v1.0/search"
const UA = "Mozilla/5.0 (compatible; vietnamworks-search-cli/1.0)"

export function writeError(error: string, code: string): void {
  process.stderr.write(JSON.stringify({ error, code }) + "\n")
}

export interface VnwSearchResponse {
  meta?: {
    nbHits?: number
    page?: number
    nbPages?: number
    hitsPerPage?: number
  }
  data?: VnwRawJob[]
}

export interface VnwRawJob {
  jobId?: number | string
  jobTitle?: string | null
  companyName?: string | null
  workingLocations?: Array<{
    cityId?: number
    cityName?: string | null
    cityNameVI?: string | null
    address?: string | null
  }>
  prettySalary?: string | null
  salaryMin?: number | null
  salaryMax?: number | null
  salaryCurrency?: string | null
  approvedOn?: string | null
  createdOn?: string | null
  expiredOn?: string | null
  jobUrl?: string | null
  jobLevel?: string | null
  jobLevelVI?: string | null
  typeWorkingId?: number | null
  jobDescription?: string | null
  jobRequirement?: string | null
  benefits?: Array<{
    benefitName?: string | null
    benefitNameVI?: string | null
    benefitValue?: string | null
  }>
  skills?: Array<{
    skillName?: string | null
  }>
}

export interface VnwJobCard {
  id: string
  title: string
  company: string | null
  location: string | null
  date: string | null
  deadline: string | null
  salary: string | null
  level: string | null
  url: string
}

export interface VnwJobDetail extends VnwJobCard {
  addresses: string[]
  skills: string[]
  benefits: string[]
  description: string | null
  requirements: string | null
}

/** POST to VietnamWorks search API with exponential backoff on 429/5xx. Returns null on 404. */
export async function vnwPost(payload: Record<string, unknown>): Promise<VnwSearchResponse | null> {
  const maxRetries = 6
  let delay = 500
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "User-Agent": UA,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    })
    if (response.status === 429 || response.status >= 500) {
      if (attempt === maxRetries) {
        throw new Error(`Request failed: ${response.status} ${response.statusText}`)
      }
      const jitter = Math.floor(Math.random() * 500)
      await new Promise((r) => setTimeout(r, delay + jitter))
      delay = Math.min(delay * 2, 8000)
      continue
    }
    if (response.status === 404) return null
    if (!response.ok) {
      throw new Error(`Request failed: ${response.status} ${response.statusText}`)
    }
    return (await response.json()) as VnwSearchResponse
  }
  throw new Error("Request failed after max retries")
}

function numericEntity(cp: number): string {
  return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ""
}

const NAMED_ENTITIES: Record<string, string> = {
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  amp: "&",
}

export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([a-zA-Z]+));/g, (m, dec, hex, name) =>
    dec
      ? numericEntity(parseInt(dec, 10))
      : hex
        ? numericEntity(parseInt(hex, 16))
        : Object.hasOwn(NAMED_ENTITIES, name)
          ? NAMED_ENTITIES[name]
          : m,
  )
}

/** Invisible/bidi/control/tag characters stripped at the CLI output boundary. */
const INVISIBLE_CHARS =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F\uFEFF\u{E0000}-\u{E007F}\u{E0100}-\u{E01EF}]/gu

export function stripInvisible<T>(value: T): T {
  if (typeof value === "string") return value.replace(INVISIBLE_CHARS, "") as T
  if (Array.isArray(value)) return value.map(stripInvisible) as T
  if (value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, stripInvisible(v)])) as T
  }
  return value
}

const ATTRS = String.raw`(?:[^>"']|"[^"]*"|'[^']*')*`
const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr",
])

function isHiddenTag(attrs: string): boolean {
  for (const m of attrs.matchAll(/([^\s"'=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    const name = m[1].toLowerCase()
    const value = m[2] ?? m[3] ?? m[4] ?? ""
    if (name === "hidden") return true
    if (
      name === "style" &&
      /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden|mso-hide\s*:\s*all)\b/i.test(value)
    ) {
      return true
    }
  }
  return false
}

/** Drop HTML comments, script/style/template blocks, and hidden elements before stripping tags. */
export function visibleHtml(html: string): string {
  const src = html
    .replace(/<!--[\s\S]*?(?:-->|$)/g, "")
    .replace(/<(script|style|template)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi, "")

  const open = new RegExp(`<([a-zA-Z][a-zA-Z0-9-]*)(\\s${ATTRS})?>`, "g")
  const kept: string[] = []
  let from = 0
  let m: RegExpExecArray | null
  while ((m = open.exec(src)) !== null) {
    if (!m[2] || !isHiddenTag(m[2])) continue
    const tag = m[1].toLowerCase()
    let end = open.lastIndex
    if (!VOID_TAGS.has(tag)) {
      const same = new RegExp(`<(/?)([a-zA-Z][a-zA-Z0-9-]*)${ATTRS}>`, "g")
      same.lastIndex = end
      end = src.length
      let depth = 1
      let s: RegExpExecArray | null
      while ((s = same.exec(src)) !== null) {
        if (s[2].toLowerCase() !== tag) continue
        if (s[1]) depth--
        else depth++
        if (depth === 0) {
          end = same.lastIndex
          break
        }
      }
    }
    kept.push(src.slice(from, m.index))
    from = end
    open.lastIndex = end
  }
  kept.push(src.slice(from))
  return kept.join("")
}

/** Convert posting HTML to clean, paragraph-preserving plain text. */
export function htmlToText(html: string | null | undefined): string | null {
  if (!html) return null
  const text = decodeHtmlEntities(
    visibleHtml(html)
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h[1-6]|tr)>/gi, "\n\n")
      .replace(/<li\b[^>]*>/gi, "\n- ")
      .replace(/<\/li>/gi, "")
      .replace(new RegExp(`<${ATTRS}>`, "g"), "")
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n[ \t]+/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
  )
  const cleaned = stripInvisible(text).trim()
  return cleaned || null
}

export function isoDate(value: string | null | undefined): string | null {
  if (!value) return null
  const m = String(value).trim().match(/^(\d{4}-\d{2}-\d{2})/)
  return m ? m[1] : null
}

export function formatSalary(raw: VnwRawJob): string | null {
  if (raw.prettySalary && raw.prettySalary.trim()) {
    return stripInvisible(raw.prettySalary.trim())
  }
  if (typeof raw.salaryMin === "number" || typeof raw.salaryMax === "number") {
    const cur = raw.salaryCurrency || "USD"
    const min = typeof raw.salaryMin === "number" && raw.salaryMin > 0 ? raw.salaryMin : null
    const max = typeof raw.salaryMax === "number" && raw.salaryMax > 0 ? raw.salaryMax : null
    if (min && max) return `${min}-${max} ${cur}`
    if (min) return `From ${min} ${cur}`
    if (max) return `Up to ${max} ${cur}`
  }
  return null
}

export function parseJobCard(raw: VnwRawJob): VnwJobCard | null {
  if (raw.jobId === undefined || raw.jobId === null) return null
  const id = String(raw.jobId).trim()
  const title = raw.jobTitle ? stripInvisible(raw.jobTitle).trim() : ""
  if (!id || !title) return null

  const cities = Array.from(
    new Set(
      (raw.workingLocations || [])
        .map((l) => (l.cityNameVI || l.cityName || "").trim())
        .filter(Boolean),
    ),
  )
  const cleanUrl = raw.jobUrl
    ? stripInvisible(raw.jobUrl.split("?")[0].trim())
    : `https://www.vietnamworks.com/job-${id}-jv`

  return stripInvisible({
    id,
    title,
    company: raw.companyName ? raw.companyName.trim() || null : null,
    location: cities.length ? cities.join(", ") : null,
    date: isoDate(raw.approvedOn) || isoDate(raw.createdOn),
    deadline: isoDate(raw.expiredOn),
    salary: formatSalary(raw),
    level: (raw.jobLevel || raw.jobLevelVI || "").trim() || null,
    url: cleanUrl,
  })
}

export function parseJobDetail(raw: VnwRawJob): VnwJobDetail | null {
  const card = parseJobCard(raw)
  if (!card) return null

  const addresses = Array.from(
    new Set(
      (raw.workingLocations || [])
        .map((l) => (l.address || "").trim())
        .filter(Boolean),
    ),
  )
  const skills = Array.from(
    new Set(
      (raw.skills || [])
        .map((s) => (s.skillName || "").trim())
        .filter(Boolean),
    ),
  )
  const benefits = (raw.benefits || [])
    .map((b) => {
      const name = (b.benefitNameVI || b.benefitName || "").trim()
      const val = (b.benefitValue || "").trim()
      if (name && val) return `${name}: ${val}`
      return name || val
    })
    .filter(Boolean)

  return stripInvisible({
    ...card,
    addresses,
    skills,
    benefits,
    description: htmlToText(raw.jobDescription),
    requirements: htmlToText(raw.jobRequirement),
  })
}

/**
 * Extract numeric VietnamWorks job ID from a bare ID or vietnamworks.com URL.
 * Rejects URLs belonging to any other host so foreign links fail closed.
 */
export function normalizeId(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  if (/^\d{4,}$/.test(trimmed)) return trimmed

  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^(?:www\.)?vietnamworks\.com\//i.test(trimmed)
      ? `https://${trimmed}`
      : null

  if (!withScheme) return null

  let parsed: URL
  try {
    parsed = new URL(withScheme)
  } catch {
    return null
  }
  if (parsed.username || parsed.password) return null
  const host = parsed.hostname.toLowerCase()
  if (host !== "vietnamworks.com" && !host.endsWith(".vietnamworks.com")) {
    return null
  }

  const m = parsed.pathname.match(/-(\d{4,})-jv\/?$/i) || parsed.pathname.match(/\/(\d{4,})(?:\/|$)/)
  return m ? m[1] : null
}

/** Format search results as an aligned terminal table. */
export function formatTable(results: VnwJobCard[]): string {
  if (results.length === 0) return "No results."
  const cols = [
    { key: "id" as const, header: "ID", max: 10 },
    { key: "title" as const, header: "TITLE", max: 40 },
    { key: "company" as const, header: "COMPANY", max: 26 },
    { key: "location" as const, header: "LOCATION", max: 18 },
    { key: "salary" as const, header: "SALARY", max: 18 },
    { key: "date" as const, header: "DATE", max: 10 },
  ]
  const trunc = (v: string | null, max: number) => {
    const s = v ?? "-"
    return s.length > max ? s.slice(0, max - 1) + "…" : s
  }
  const widths = cols.map((c) =>
    Math.max(c.header.length, ...results.map((r) => trunc(r[c.key], c.max).length)),
  )
  const line = (vals: string[]) => vals.map((v, i) => v.padEnd(widths[i])).join("  ").trimEnd()
  const header = line(cols.map((c) => c.header))
  const sep = "-".repeat(header.length)
  const rows = results.map((r) => line(cols.map((c) => trunc(r[c.key], c.max))))
  return [header, sep, ...rows].join("\n")
}
