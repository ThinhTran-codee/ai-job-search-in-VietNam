# vietnamworks-cli

Zero-dependency Bun CLI for searching public job listings on [VietnamWorks](https://www.vietnamworks.com) across all 63+ provinces and cities in Vietnam.

## Commands

```bash
bun run src/cli.ts search -q "Backend Engineer" -l "Ha Noi" --jobage 14 --format table
bun run src/cli.ts detail 2147789 --format plain
```

## Development

```bash
bun install --ignore-scripts
bun run typecheck
bun test
```

All tests in `tests/` run strictly offline with `no-network.ts` preloaded.
