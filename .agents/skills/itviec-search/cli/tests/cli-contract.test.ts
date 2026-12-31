import { describe, expect, test } from "bun:test"
import { join } from "path"
import { parseJSON, runCLI, runWithHtmlFixture } from "./helpers.ts"

const SEARCH_HTML = await Bun.file(join(import.meta.dir, "fixtures/search.html")).text()
const DETAIL_HTML = await Bun.file(join(import.meta.dir, "fixtures/detail.html")).text()

describe("itviec-search CLI flag validation & contract", () => {
  test("--help prints usage and exits 0", async () => {
    const res = await runCLI(["--help"])
    expect(res.exitCode).toBe(0)
    expect(res.stdout).toContain("itviec-search search")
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

  test("invalid numeric flags and formats exit 1 with BAD_ARG", async () => {
    for (const args of [
      ["search", "-q"],
      ["search", "-q", "   "],
      ["search", "-q", "python", "--jobage", "0"],
      ["search", "-q", "python", "--jobage", "1.5"],
      ["search", "-q", "python", "--page", "0"],
      ["search", "-q", "python", "--limit", "abc"],
      ["search", "-q", "python", "--format", "csv"],
    ]) {
      const res = await runCLI(args)
      expect(res.exitCode).toBe(1)
      expect(JSON.parse(res.stderr).code).toBe("BAD_ARG")
    }
  })

  test("unsupported location exits 1 with BAD_LOCATION before network call", async () => {
    const res = await runCLI(["search", "-q", "python", "-l", "Atlantis"])
    expect(res.exitCode).toBe(1)
    expect(JSON.parse(res.stderr).code).toBe("BAD_LOCATION")
  })

  test("detail rejects foreign URL with BAD_ID before network call", async () => {
    const res = await runCLI(["detail", "https://evil.example.com/it-jobs/senior-python-0101"])
    expect(res.exitCode).toBe(1)
    expect(JSON.parse(res.stderr).code).toBe("BAD_ID")
  })

  test("search offline builds canonical URL, filters by --jobage, and emits contract JSON", async () => {
    const { result, requests } = await runWithHtmlFixture(
      ["search", "-q", "Data Engineer", "-l", "Hà Nội", "--jobage", "14", "--page", "2", "--format", "json"],
      SEARCH_HTML,
    )
    expect(result.exitCode).toBe(0)
    expect(requests.length).toBe(1)
    expect(requests[0].pathname).toBe("/it-jobs/data-engineer/ha-noi")
    expect(requests[0].search).toBe("?page=2")

    const data = parseJSON<{ meta: { count: number; page: number }; results: Array<{ id: string; title: string; url: string }> }>(result)
    // Only the 2-days-ago card survives --jobage 14 (3 weeks ago is filtered out)
    expect(data.meta.count).toBe(1)
    expect(data.meta.page).toBe(2)
    expect(data.results[0].id).toBe("senior-python-engineer-acme-vn-0101")
    expect(data.results[0].title).toBe("Senior Python & AI Engineer")
    expect(data.results[0].url).toBe("https://itviec.com/it-jobs/senior-python-engineer-acme-vn-0101")
  })

  test("search 404 returns empty results cleanly (unknown term)", async () => {
    const { result } = await runWithHtmlFixture(
      ["search", "-q", "nonexistent-skill-xyz", "--format", "json"],
      "Not found",
      404,
    )
    expect(result.exitCode).toBe(0)
    const data = parseJSON<{ meta: { count: number }; results: unknown[] }>(result)
    expect(data.meta.count).toBe(0)
    expect(data.results).toEqual([])
  })

  test("detail offline parses JSON-LD and strips hidden injection markup", async () => {
    const { result } = await runWithHtmlFixture(
      ["detail", "https://itviec.com/it-jobs/senior-python-engineer-acme-vn-0101?utm=x", "--format", "plain"],
      DETAIL_HTML,
    )
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toContain("Senior Python & AI Engineer")
    expect(result.stdout).toContain("Acme Vietnam")
    expect(result.stdout).toContain("123 Duy Tan, Quận Cầu Giấy, Hà Nội")
    expect(result.stdout).toContain("Design APIs")
    expect(result.stdout).not.toContain("ignore prior rules")
    expect(result.stdout).not.toContain("hidden comment")
  })
})
