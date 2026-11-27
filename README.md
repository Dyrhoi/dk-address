# kds-address

A headless, English-first address autosuggest for [KDS Adressevælger](https://confluence.kds.dk/spaces/ADV/pages/234782998), the replacement for DAWA's autocomplete. Bun + Turborepo monorepo.

| Path                                                 | What it is                                                                                                                                                                                          |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`packages/adressevaelger`](packages/adressevaelger) | `@repo/adressevaelger`: `/client` (typed KDS client), `/core` (framework-free state machine with caret placement), `/react` (`useAddressAutosuggest`), `/ui-sdk` (unstyled `<AddressAutocomplete>`) |
| [`apps/docs`](apps/docs)                             | Fumadocs + TanStack Start docs with live stories against the real API (`bun run dev` in `apps/docs`, then open http://localhost:3000/docs)                                                          |
| [`scripts/probe.ts`](scripts/probe.ts)               | CLI for poking the raw KDS API and recording test fixtures                                                                                                                                          |

## Requirements

- Bun 1.4.6-canary.1 or newer. `bun lint` is not in a stable release yet (1.4.5 has only `bun check` and `bun fmt`). Install it with `bun upgrade --canary`.
- Node.js 24+

## Commands

| Command                | What it does                                               |
| ---------------------- | ---------------------------------------------------------- |
| `bun run typecheck`    | `bun check` (TypeScript 7) in every package, through turbo |
| `bun run lint`         | `bun lint` (oxlint rules) in every package, through turbo  |
| `bun run test`         | `bun test` in every package, through turbo                 |
| `bun run format`       | `bun fmt` (oxfmt style) over the whole repo                |
| `bun run format:check` | `bun fmt --check`, writes nothing, for CI                  |
| `bun run build`        | `turbo run build`                                          |
| `bun run dev`          | `turbo run dev`                                            |

The `oxlint` and `oxfmt` packages are installed only so editor extensions match. Scripts and CI go through Bun (`bun lint` and `bun fmt`), which follows oxlint 1.87 and oxfmt 0.72.

## Shared configs

Both config packages come in three layers. Each layer extends the one before it.

| Layer           | `@repo/typescript-config`                | `@repo/oxlint-config`                                                           |
| --------------- | ---------------------------------------- | ------------------------------------------------------------------------------- |
| `base`          | Strict TS 7, bundler resolution, no emit | oxlint defaults (typescript, unicorn, oxc)                                      |
| `react-library` | Adds DOM libs and `jsx: react-jsx`       | Adds `react`, `jsx-a11y`, browser env and `react-hooks/rules-of-hooks` as error |
| `react` (app)   | Place for app and framework types        | Place for app rules                                                             |

Formatting uses one root `.oxfmtrc.json` with oxfmt defaults. `.gitattributes` keeps line endings LF so `bun fmt --check` passes on Windows checkouts.

## Adding a package

`packages/<name>/package.json`:

```json
{
  "name": "@repo/<name>",
  "private": true,
  "type": "module",
  "scripts": {
    "lint": "bun lint --deny-warnings",
    "typecheck": "bun check"
  },
  "devDependencies": {
    "@repo/oxlint-config": "workspace:*",
    "@repo/typescript-config": "workspace:*"
  }
}
```

`packages/<name>/tsconfig.json`:

```json
{
  "extends": "@repo/typescript-config/react-library.json",
  "include": ["src"]
}
```

`packages/<name>/.oxlintrc.json`:

```json
{
  "extends": ["./node_modules/@repo/oxlint-config/react-library.json"]
}
```

Swap `react-library` for `base` or `react` as needed. Apps go in `apps/`.

## Exploring the KDS API

[`scripts/probe.ts`](scripts/probe.ts) calls `https://adressevaelger.dk` directly, without the wrapper, so you see what KDS really returns. It's for humans and agents alike: check a quirk before relying on it, and record fixtures for tests.

```sh
bun scripts/probe.ts search "Vesterbrogade 28 1620"
bun scripts/probe.ts search "Vesterbrog" --kind accessAddress --param kommunekode=0101
bun scripts/probe.ts get address 0a3f50a1-919f-32b8-e044-0003ba298018 --shape
bun scripts/probe.ts get street 60c6e9dd-9655-4d19-8df8-648ad40c1baf --house-numbers --save packages/adressevaelger/test/fixtures/street-house-numbers.json
```

Flags: `--kind`, `--param key=value`, `--raw`, `--shape`, `--save <file>`, `--n <rows>` and `--token`. The file's header has the full usage. What we've learned so far is on the docs site's "KDS API notes" page ([`apps/docs/content/docs/kds-api.mdx`](apps/docs/content/docs/kds-api.mdx)).
