import { describe, expect, test } from "bun:test"
import { resolveLocationIds } from "../src/cities.ts"
import { normalizeId, parseJobCard, parseJobDetail } from "../src/helpers.ts"
import { isWithinDays } from "../src/commands/search.ts"

describe("cities resolver (nationwide Vietnam)", () => {
  test("resolves Vietnamese, English, and common aliases across provinces", () => {
    expect(resolveLocationIds("Hà Nội")).toEqual({ ids: [24], unknown: [] })
    expect(resolveLocationIds("Hanoi, Vietnam")).toEqual({ ids: [24], unknown: [] })
    expect(resolveLocationIds("TP. Hồ Chí Minh")).toEqual({ ids: [29], unknown: [] })
    expect(resolveLocationIds("HCMC, Đà Nẵng, Hải Phòng, Cần Thơ")).toEqual({
      ids: [29, 17, 28, 15],
      unknown: [],
    })
    expect(resolveLocationIds("Bình Dương, Bắc Ninh, Huế")).toEqual({
      ids: [11, 7, 57],
      unknown: [],
    })
  })

  test("reports unknown cities cleanly", () => {
    expect(resolveLocationIds("Ha Noi, UnknownTown")).toEqual({
      ids: [24],
      unknown: ["UnknownTown"],
    })
  })
})

describe("normalizeId & parsers", () => {
  test("accepts numeric IDs and vietnamworks.com URLs only", () => {
    expect(normalizeId("2147789")).toBe("2147789")
    expect(normalizeId("https://www.vietnamworks.com/senior-ai-developer-2147789-jv?foo=bar")).toBe("2147789")
    expect(normalizeId("vietnamworks.com/senior-ai-developer-2147789-jv")).toBe("2147789")
    expect(normalizeId("https://vietnamworks.com.evil.com/job-2147789-jv")).toBeNull()
    expect(normalizeId("https://vietnamworks.com@evil.com/job-2147789-jv")).toBeNull()
    expect(normalizeId("not-an-id")).toBeNull()
  })

  test("parseJobCard preserves nulls for missing fields and strips query strings", () => {
    const card = parseJobCard({
      jobId: 999999,
      jobTitle: "Backend Developer",
      companyName: null,
      workingLocations: [],
      jobUrl: "https://www.vietnamworks.com/backend-developer-999999-jv?utm_source=x",
    })
    expect(card).toEqual({
      id: "999999",
      title: "Backend Developer",
      company: null,
      location: null,
      date: null,
      deadline: null,
      salary: null,
      level: null,
      url: "https://www.vietnamworks.com/backend-developer-999999-jv",
    })
  })

  test("parseJobDetail converts HTML paragraphs and list items cleanly", () => {
    const detail = parseJobDetail({
      jobId: 10001,
      jobTitle: "QA Engineer",
      jobDescription: "<p>Line one &amp; two</p><ul><li>Item A</li><li>Item B</li></ul>",
      jobRequirement: "<p>3+ years</p>",
    })
    expect(detail?.description).toContain("Line one & two")
    expect(detail?.description).toContain("- Item A")
    expect(detail?.description).toContain("- Item B")
    expect(detail?.requirements).toBe("3+ years")
  })

  test("isWithinDays filters dates accurately", () => {
    const now = new Date("2026-12-31T12:00:00Z")
    expect(isWithinDays("2026-12-25", 14, now)).toBe(true)
    expect(isWithinDays("2026-12-01", 14, now)).toBe(false)
    expect(isWithinDays(null, 14, now)).toBe(false)
  })
})
