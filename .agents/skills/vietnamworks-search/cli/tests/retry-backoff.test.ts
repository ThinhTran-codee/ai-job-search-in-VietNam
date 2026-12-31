import { afterEach, describe, expect, test } from "bun:test"
import { vnwPost } from "../src/helpers.ts"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe("vnwPost retry/backoff and timeout", () => {
  test("retries on 429 and succeeds on next attempt", async () => {
    let calls = 0
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      calls++
      expect(init?.signal).toBeDefined()
      if (calls === 1) {
        return new Response("rate limited", { status: 429, statusText: "Too Many Requests" })
      }
      return new Response(JSON.stringify({ meta: { nbHits: 1 }, data: [] }), { status: 200 })
    }) as unknown as typeof fetch

    const res = await vnwPost({ query: "python" })
    expect(calls).toBe(2)
    expect(res?.meta?.nbHits).toBe(1)
  })

  test("returns null on 404 without retrying", async () => {
    let calls = 0
    globalThis.fetch = (async () => {
      calls++
      return new Response("not found", { status: 404 })
    }) as unknown as typeof fetch

    const res = await vnwPost({ query: "missing" })
    expect(calls).toBe(1)
    expect(res).toBeNull()
  })
})
