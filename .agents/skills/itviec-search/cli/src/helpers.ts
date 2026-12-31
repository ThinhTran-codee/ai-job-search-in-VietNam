export const BASE_URL = "https://itviec.com"
const UA = "Mozilla/5.0 (compatible; itviec-search-cli/1.0)"

export function writeError(error: string, code: string): void {
  process.stderr.write(JSON.stringify({ error, code }) + "\n")
}

export interface ItviecJobCard {
  id: string
  title: string
  company: string | null
  location: string | null
  workplace: string | null
  date: string | null
  postedAgo: string | null
  postedDaysAgo: number | null
  skills: string[]
  url: string
}

export interface ItviecJobDetail {
  id: string
  title: string
  company: string | null
  location: string | null
  addresses: string[]
  date: string | null
  deadline: string | null
  employmentType: string | null
  salary: string | null
  skills: string[]
  benefits: string | null
  description: string | null
  url: string
}

/** Fetch HTML with exponential backoff on 429/5xx. Returns "" on 404. */
export async function htmlFetch(url: string): Promise<string> {
  const maxRetries = 6
  let delay = 500
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(url, {
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,vi;q=0.8",
      },
      redirect: "follow",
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
    if (response.status === 404) return ""
    if (!response.ok) {
      throw new Error(`Request failed: ${response.status} ${response.statusText}`)
    }
    return response.text()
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

function stripInlineTags(html: string): string {
  return decodeHtmlEntities(visibleHtml(html).replace(new RegExp(`<${ATTRS}>`, "g"), " ").replace(/\s+/g, " ").trim())
}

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

const CITY_SLUGS: Record<string, string> = {
  "ha noi": "ha-noi",
  "hanoi": "ha-noi",
  "hn": "ha-noi",
  "ho chi minh": "ho-chi-minh-hcm",
  "ho chi minh hcm": "ho-chi-minh-hcm",
  "hcm": "ho-chi-minh-hcm",
  "hcmc": "ho-chi-minh-hcm",
  "tphcm": "ho-chi-minh-hcm",
  "tp hcm": "ho-chi-minh-hcm",
  "saigon": "ho-chi-minh-hcm",
  "sai gon": "ho-chi-minh-hcm",
  "da nang": "da-nang",
  "danang": "da-nang",
  "dn": "da-nang",
  "others": "others",
  "other": "others",
  "khac": "others",
}

/**
 * Resolve location input into an ITviec city slug.
 * Returns `""` for nationwide ("Vietnam"), a valid slug for supported cities,
 * or `null` for an unsupported location.
 */
export function resolveCitySlug(location: string): string | null {
  const norm = location
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/^(tp\.?|thanh pho)\s+/g, "")
    .replace(/\b(city|vietnam|viet nam|vn)\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()

  if (!norm) return ""
  return Object.hasOwn(CITY_SLUGS, norm) ? CITY_SLUGS[norm] : null
}

/** Convert a search term into ITviec's URL path slug (`/it-jobs/<slug>`). */
export function slugifyQuery(query: string): string {
  return query
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/\+\+/g, "-plus-plus")
    .replace(/#/g, "-sharp")
    .replace(/\./g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function buildSearchUrl(query: string, citySlug: string, page: number): string {
  const parts = [`${BASE_URL}/it-jobs`]
  const qSlug = slugifyQuery(query)
  if (qSlug) parts.push(qSlug)
  if (citySlug) parts.push(citySlug)
  const base = parts.join("/")
  return page > 1 ? `${base}?page=${page}` : base
}

const AGE_UNIT_DAYS: Record<string, number> = {
  second: 0,
  minute: 0,
  hour: 0,
  day: 1,
  week: 7,
  month: 30,
  year: 365,
}

export function parsePostedAgo(text: string | null): number | null {
  if (!text) return null
  const m = text.match(/(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago/i)
  if (!m) return null
  return Number(m[1]) * AGE_UNIT_DAYS[m[2].toLowerCase()]
}

function isoFromDaysAgo(daysAgo: number | null, now: Date): string | null {
  if (daysAgo === null) return null
  const d = new Date(now.getTime() - daysAgo * 86_400_000)
  return d.toISOString().slice(0, 10)
}

/**
 * Parse ITviec search HTML by splitting on each card's slug attribute so one
 * malformed card cannot break the rest.
 */
export function parseJobCards(html: string, now = new Date()): ItviecJobCard[] {
  const results: ItviecJobCard[] = []
  const chunks = html.split(/data-search--job-selection-job-slug-value=/).slice(1)

  for (const chunk of chunks) {
    const slugMatch = chunk.match(/^['"]([^'"]+)['"]/)
    if (!slugMatch) continue
    const id = stripInvisible(slugMatch[1]).trim()
    if (!id) continue

    const titleMatch = chunk.match(/data-search--job-selection-target=['"]jobTitle['"][^>]*>([\s\S]*?)<\/h3>/i)
    const title = titleMatch ? stripInlineTags(titleMatch[1]) : ""
    if (!title) continue

    const companyMatch = chunk.match(/class=["'][^"']*text-rich-grey[^"']*["'][^>]*href=["']\/companies\/[^"']+["'][^>]*>([\s\S]*?)<\/a>/i)
      || chunk.match(/href=["']\/companies\/[^"']+["'][^>]*class=["'][^"']*text-rich-grey[^"']*["'][^>]*>([\s\S]*?)<\/a>/i)
    const company = companyMatch ? stripInlineTags(companyMatch[1]) || null : null

    const postedMatch = chunk.match(/Posted\s+(\d+\s+(?:second|minute|hour|day|week|month|year)s?\s+ago)/i)
    const postedAgo = postedMatch ? postedMatch[1].replace(/\s+/g, " ").trim() : null
    const postedDaysAgo = parsePostedAgo(postedAgo)
    const date = isoFromDaysAgo(postedDaysAgo, now)

    const workplaceMatch = chunk.match(/class=['"]text-rich-grey flex-shrink-0['"]>\s*([^<]+?)\s*<\/div>/i)
    const workplace = workplaceMatch ? stripInlineTags(workplaceMatch[1]) || null : null

    const locationMatch = chunk.match(/class=['"][^'"]*text-rich-grey text-truncate[^'"]*['"][^>]*title=['"]([^'"]+)['"]/i)
      || chunk.match(/class=['"][^'"]*text-rich-grey text-truncate[^'"]*['"][^>]*>([\s\S]*?)<\/div>/i)
    const location = locationMatch ? stripInlineTags(locationMatch[1]) || null : null

    const skills: string[] = []
    for (const sm of chunk.matchAll(/data-responsive-tag-list-target=["']tag["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      const tag = stripInlineTags(sm[1])
      if (tag && !skills.includes(tag)) skills.push(tag)
    }

    results.push(
      stripInvisible({
        id,
        title,
        company,
        location,
        workplace,
        date,
        postedAgo,
        postedDaysAgo,
        skills,
        url: `${BASE_URL}/it-jobs/${id}`,
      }),
    )
  }

  return results
}

function isoDate(value: unknown): string | null {
  if (typeof value !== "string") return null
  const m = value.trim().match(/^(\d{4}-\d{2}-\d{2})/)
  return m ? m[1] : null
}

function formatBaseSalary(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null
  const obj = raw as Record<string, unknown>
  const currency = typeof obj.currency === "string" ? obj.currency : ""
  const val = obj.value as Record<string, unknown> | undefined
  if (val && typeof val === "object") {
    const min = typeof val.minValue === "number" ? val.minValue : null
    const max = typeof val.maxValue === "number" ? val.maxValue : null
    const single = typeof val.value === "number" ? val.value : null
    const unit = typeof val.unitText === "string" ? `/${val.unitText.toLowerCase()}` : ""
    if (min !== null && max !== null) return `${min}-${max} ${currency}${unit}`.trim()
    if (single !== null) return `${single} ${currency}${unit}`.trim()
  }
  return null
}

/** Parse ITviec detail page HTML via its Schema.org JobPosting JSON-LD block. */
export function parseJobDetail(html: string, slug: string): ItviecJobDetail | null {
  const blocks = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)
  let posting: Record<string, unknown> | null = null

  for (const m of blocks) {
    try {
      const parsed = JSON.parse(m[1].trim())
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed["@type"] === "JobPosting") {
        posting = parsed as Record<string, unknown>
        break
      }
    } catch {
      continue
    }
  }
  if (!posting) return null

  const title = typeof posting.title === "string" ? stripInvisible(decodeHtmlEntities(posting.title)).trim() : ""
  if (!title) return null

  const org = posting.hiringOrganization as Record<string, unknown> | undefined
  const company = typeof org?.name === "string" ? decodeHtmlEntities(org.name).trim() || null : null

  const rawLocations = Array.isArray(posting.jobLocation)
    ? posting.jobLocation
    : posting.jobLocation
      ? [posting.jobLocation]
      : []

  const regions: string[] = []
  const addresses: string[] = []
  for (const loc of rawLocations) {
    const addr = (loc as Record<string, unknown>)?.address as Record<string, unknown> | undefined
    if (!addr || typeof addr !== "object") continue
    const cleanPart = (v: unknown) => {
      if (typeof v !== "string") return ""
      const s = v.trim()
      return !s || s.toLowerCase() === "not available" ? "" : s
    }
    const region = cleanPart(addr.addressRegion)
    if (region && !regions.includes(region)) regions.push(region)
    const full = [cleanPart(addr.streetAddress), cleanPart(addr.addressLocality), region].filter(Boolean).join(", ")
    if (full && !addresses.includes(full)) addresses.push(full)
  }

  const skills =
    typeof posting.skills === "string"
      ? posting.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : Array.isArray(posting.skills)
        ? posting.skills.map((s) => String(s).trim()).filter(Boolean)
        : []

  const employmentType = Array.isArray(posting.employmentType)
    ? posting.employmentType.map((e) => String(e).trim()).filter(Boolean).join(", ") || null
    : typeof posting.employmentType === "string"
      ? posting.employmentType.trim() || null
      : null

  return stripInvisible({
    id: slug,
    title,
    company,
    location: regions.length ? regions.join(", ") : null,
    addresses,
    date: isoDate(posting.datePosted),
    deadline: isoDate(posting.validThrough),
    employmentType,
    salary: formatBaseSalary(posting.baseSalary),
    skills,
    benefits: typeof posting.jobBenefits === "string" ? htmlToText(posting.jobBenefits) : null,
    description: typeof posting.description === "string" ? htmlToText(posting.description) : null,
    url: `${BASE_URL}/it-jobs/${slug}`,
  })
}

/**
 * Extract ITviec job slug from a bare slug or itviec.com/it-jobs/<slug> URL.
 * Rejects URLs on any foreign host (fail-closed).
 */
export function normalizeSlug(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  if (/^[a-z0-9][a-z0-9-]{2,}$/i.test(trimmed)) {
    return trimmed.toLowerCase()
  }

  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^(?:www\.)?itviec\.com\//i.test(trimmed)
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
  if (host !== "itviec.com" && !host.endsWith(".itviec.com")) return null

  const m = parsed.pathname.match(/^\/(?:it-jobs|jobs)\/([a-z0-9][a-z0-9-]{2,})\/?$/i)
  return m ? m[1].toLowerCase() : null
}

export function formatTable(results: ItviecJobCard[]): string {
  if (results.length === 0) return "No results."
  const cols = [
    { key: "title" as const, header: "TITLE", max: 42 },
    { key: "company" as const, header: "COMPANY", max: 24 },
    { key: "location" as const, header: "LOCATION", max: 14 },
    { key: "workplace" as const, header: "MODE", max: 10 },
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
