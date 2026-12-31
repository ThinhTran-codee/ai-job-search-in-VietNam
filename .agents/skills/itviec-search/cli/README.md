# itviec-cli

Zero-dependency Bun CLI for searching public IT job listings on [ITviec](https://itviec.com).

## Commands

```bash
bun run src/cli.ts search -q "Python" -l "Ha Noi" --jobage 14 --format table
bun run src/cli.ts detail <slug-or-url> --format plain
```

## Development

```bash
bun install --ignore-scripts
bun run typecheck
bun test
```

All tests in `tests/` run strictly offline with `no-network.ts` preloaded. Live queries require a Vietnam IP due to Cloudflare GeoIP filtering.
