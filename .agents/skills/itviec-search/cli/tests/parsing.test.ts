import { describe, expect, test } from "bun:test"
import {
  buildSearchUrl,
  normalizeSlug,
  parseJobCards,
  parsePostedAgo,
  resolveCitySlug,
  slugifyQuery,
} from "../src/helpers.ts"

describe("ITviec URL builders and parsers", () => {
  test("resolveCitySlug handles Hanoi, HCMC, Da Nang, Others, and nationwide Vietnam", () => {
    expect(resolveCitySlug("Hà Nội")).toBe("ha-noi")
    expect(resolveCitySlug("Hanoi, Vietnam")).toBe("ha-noi")
    expect(resolveCitySlug("TP. Hồ Chí Minh")).toBe("ho-chi-minh-hcm")
    expect(resolveCitySlug("HCMC")).toBe("ho-chi-minh-hcm")
    expect(resolveCitySlug("Đà Nẵng")).toBe("da-nang")
    expect(resolveCitySlug("Vietnam")).toBe("")
    expect(resolveCitySlug("Mars")).toBeNull()
  })

  test("slugifyQuery handles C++, C#, Node.js, and Vietnamese accents", () => {
    expect(slugifyQuery("Data Engineer")).toBe("data-engineer")
    expect(slugifyQuery("C++")).toBe("c-plus-plus")
    expect(slugifyQuery("C#")).toBe("c-sharp")
    expect(slugifyQuery("Node.js")).toBe("nodejs")
    expect(slugifyQuery("Kỹ sư dữ liệu")).toBe("ky-su-du-lieu")
  })

  test("buildSearchUrl constructs canonical paths with optional page", () => {
    expect(buildSearchUrl("Python", "ha-noi", 1)).toBe("https://itviec.com/it-jobs/python/ha-noi")
    expect(buildSearchUrl("Python", "", 3)).toBe("https://itviec.com/it-jobs/python?page=3")
  })

  test("normalizeSlug accepts slugs and itviec.com URLs only", () => {
    expect(normalizeSlug("senior-python-0101")).toBe("senior-python-0101")
    expect(normalizeSlug("https://itviec.com/it-jobs/senior-python-0101?utm=1")).toBe("senior-python-0101")
    expect(normalizeSlug("https://itviec.com.evil.com/it-jobs/senior-python-0101")).toBeNull()
    expect(normalizeSlug("https://itviec.com@evil.com/it-jobs/senior-python-0101")).toBeNull()
  })

  test("parsePostedAgo converts relative ages to day counts", () => {
    expect(parsePostedAgo("15 hours ago")).toBe(0)
    expect(parsePostedAgo("3 days ago")).toBe(3)
    expect(parsePostedAgo("2 weeks ago")).toBe(14)
    expect(parsePostedAgo("1 month ago")).toBe(30)
    expect(parsePostedAgo(null)).toBeNull()
  })

  test("parseJobCards skips malformed chunks without breaking valid cards", () => {
    const html = `
      data-search--job-selection-job-slug-value='broken-card-no-title'
      data-search--job-selection-job-slug-value='valid-card-123'
      <h3 data-search--job-selection-target='jobTitle'><a>Valid Engineer</a></h3>
    `
    const cards = parseJobCards(html, new Date("2026-12-31T00:00:00Z"))
    expect(cards.length).toBe(1)
    expect(cards[0].id).toBe("valid-card-123")
    expect(cards[0].title).toBe("Valid Engineer")
  })
})
