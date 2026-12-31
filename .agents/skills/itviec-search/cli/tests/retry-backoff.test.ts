import { afterEach, describe, expect, test } from "bun:test"
import { htmlFetch } from "../src/helpers.ts"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe("htmlFetch retry/backoff and timeout", () => {
  test("retries 429 and returns HTML on next attempt", async () => {
    let calls = 0
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      calls++
      expect(init?.signal).toBeDefined()
      if (calls === 1) return new Response("slow down", { status: 429 })
      return new Response("<html>ok</html>", { status: 200 })
    }) as unknown as typeof fetch

    const res = await htmlFetch("https://itviec.com/it-jobs/python")
    expect(calls).toBe(2)
    expect(res).toBe("<html>ok</html>")
  })

  test("returns empty string on 404 without retrying", async () => {
    let calls = 0
    globalThis.fetch = (async () => {
      calls++
      return new Response("not found", { status: 404 })
    }) as unknown as typeof fetch

    const res = await htmlFetch("https://itviec.com/it-jobs/unknown")
    expect(calls).toBe(1)
    expect(res).toBe("")
  })
})
