import { describe, expect, test } from "bun:test"
import { join } from "path"
import { parseJSON, runCLI, runWithFixture } from "./helpers.ts"

const FIXTURE = await Bun.file(join(import.meta.dir, "fixtures/search-response.json")).json()

describe("vietnamworks-search CLI flag validation & contract", () => {
  test("--help prints usage and exits 0", async () => {
    const res = await runCLI(["--help"])
    expect(res.exitCode).toBe(0)
    expect(res.stdout).toContain("vietnamworks-search search")
  })

  test("unknown flag exits 1 with BAD_ARG on stderr", async () => {
    const res = await runCLI(["search", "-q", "python", "--bogus"])
    expect(res.exitCode).toBe(1)
    expect(res.stdout).toBe("")
    expect(JSON.parse(res.stderr).code).toBe("BAD_ARG")
  })

  test("missing both --query and --location exits 1 with NO_QUERY", async () => {
    const res = await runCLI(["search"])
    expect(res.exitCode).toBe(1)
    expect(JSON.parse(res.stderr).code).toBe("NO_QUERY")
  })

  test("empty or missing value for -q exits 1 with BAD_ARG", async () => {
    for (const args of [["search", "-q"], ["search", "-q", "--jobage", "7"], ["search", "-q", "   "]]) {
      const res = await runCLI(args)
      expect(res.exitCode).toBe(1)
      expect(JSON.parse(res.stderr).code).toBe("BAD_ARG")
    }
  })

  test("non-positive or fractional numeric flags exit 1 with BAD_ARG", async () => {
    for (const args of [
      ["search", "-q", "python", "--jobage", "0"],
      ["search", "-q", "python", "--jobage", "0.5"],
      ["search", "-q", "python", "--jobage", "abc"],
      ["search", "-q", "python", "--page", "0"],
      ["search", "-q", "python", "--page", "1.5"],
      ["search", "-q", "python", "--limit", "0"],
      ["search", "-q", "python", "--format", "xml"],
    ]) {
      const res = await runCLI(args)
      expect(res.exitCode).toBe(1)
      expect(JSON.parse(res.stderr).code).toBe("BAD_ARG")
    }
  })

  test("unknown location exits 1 with BAD_LOCATION before network call", async () => {
    const res = await runCLI(["search", "-q", "python", "-l", "Atlantis"])
    expect(res.exitCode).toBe(1)
    expect(JSON.parse(res.stderr).code).toBe("BAD_LOCATION")
  })

  test("detail rejects foreign URL with BAD_ID before network call", async () => {
    const res = await runCLI(["detail", "https://evil.example.com/job-2147789-jv"])
    expect(res.exitCode).toBe(1)
    expect(JSON.parse(res.stderr).code).toBe("BAD_ID")
  })

  test("search offline with multi-city filter sends mapped cityIds and returns contract JSON", async () => {
    const { result, bodies } = await runWithFixture(
      ["search", "-q", "python", "-l", "Hà Nội, HCM", "--page", "2", "--limit", "1", "--format", "json"],
      FIXTURE,
    )
    expect(result.exitCode).toBe(0)
    expect(bodies.length).toBe(1)
    expect(bodies[0].page).toBe(1)
    expect(bodies[0].filter).toEqual([{ field: "workingLocations.cityId", value: "24,29" }])

    const data = parseJSON<{ meta: { count: number; page: number }; results: Array<{ id: string; url: string }> }>(result)
    expect(data.meta.count).toBe(1)
    expect(data.meta.page).toBe(2)
    expect(data.results[0].id).toBe("2147789")
    expect(data.results[0].url).toBe("https://www.vietnamworks.com/senior-backend-engineer-2147789-jv")
  })

  test("detail offline by URL extracts jobId and outputs readable plain text", async () => {
    const { result, bodies } = await runWithFixture(
      ["detail", "https://www.vietnamworks.com/senior-backend-engineer-2147789-jv?utm_source=foo", "--format", "plain"],
      { meta: { nbHits: 1 }, data: [FIXTURE.data[0]] },
    )
    expect(result.exitCode).toBe(0)
    expect(bodies[0].filter).toEqual([{ field: "jobId", value: "2147789" }])
    expect(result.stdout).toContain("Senior Backend Engineer (Python / Go)")
    expect(result.stdout).toContain("Thiết kế API REST & gRPC")
    expect(result.stdout).toContain("BHXH full lương")
  })
})
