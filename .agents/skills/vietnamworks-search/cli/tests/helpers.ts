import { join } from "path"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"

const CLI_PATH = join(import.meta.dir, "../src/cli.ts")
const NO_NETWORK = join(import.meta.dir, "no-network.ts")

export interface CLIResult {
  stdout: string
  stderr: string
  exitCode: number
}

export async function runCLI(args: string[], preload = NO_NETWORK): Promise<CLIResult> {
  const proc = Bun.spawn(["bun", "run", "--preload", preload, CLI_PATH, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  })

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ])

  return { stdout: stdout.trim(), stderr: stderr.trim(), exitCode }
}

/** Run CLI commands against a local HTTP fixture server, rejecting unexpected origins. */
export async function runWithFixture(
  args: string[],
  fixtureBody: unknown,
): Promise<{ result: CLIResult; bodies: Record<string, unknown>[] }> {
  const bodies: Record<string, unknown>[] = []
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      if (request.method === "POST") {
        bodies.push((await request.json()) as Record<string, unknown>)
      }
      return new Response(JSON.stringify(fixtureBody), {
        headers: { "Content-Type": "application/json" },
      })
    },
  })

  const dir = mkdtempSync(join(tmpdir(), "vnw-fixture-"))
  const preload = join(dir, "fetch.ts")
  writeFileSync(
    preload,
    `
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.origin !== "https://ms.vietnamworks.com" || url.pathname !== "/job-search/v1.0/search") {
        throw new Error("Unexpected external request: " + url.href);
      }
      return originalFetch(${JSON.stringify(server.url.origin)} + url.pathname, init);
    };
    `,
  )

  try {
    return { result: await runCLI(args, preload), bodies }
  } finally {
    server.stop(true)
    rmSync(dir, { recursive: true, force: true })
  }
}

export function parseJSON<T = unknown>(result: CLIResult): T {
  if (result.exitCode !== 0) {
    throw new Error(`CLI exited with code ${result.exitCode}. stderr: ${result.stderr}`)
  }
  return JSON.parse(result.stdout) as T
}
