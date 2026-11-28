# dk-address

Danish address autocomplete for React, built on [KDS Adressevælger](https://confluence.kds.dk/spaces/ADV/pages/234782998), the replacement for DAWA's autocomplete. Bun + Turborepo monorepo.

| Path                                                           | What it is                                                                                                                                                                    |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`packages/client`](packages/client)                           | `@dk-address/client`: typed KDS client                                                                                                                                        |
| [`packages/core`](packages/core)                               | `@dk-address/core`: framework-free state machine with caret placement                                                                                                         |
| [`packages/react`](packages/react)                             | `@dk-address/react`: unstyled `<AddressInput>` compound components and `useAddressAutosuggest()` for other UI libraries                                                       |
| [`packages/kds-fixtures`](packages/kds-fixtures)               | `@repo/kds-fixtures`: recorded KDS responses and `fixtureFetch()`, for the tests of every package and block                                                                   |
| [`blocks/antd`](blocks/antd), [`blocks/shadcn`](blocks/shadcn) | Copy-paste Ant Design and shadcn/ui blocks, each tested with its own dependencies; the docs iframe their demos                                                                |
| [`apps/docs`](apps/docs)                                       | Fumadocs + TanStack Start docs with live stories against the real API (`bun run dev` from the root starts the docs and the block demos, then open http://localhost:3000/docs) |
| [`packages/vitest-config`](packages/vitest-config)             | `@repo/vitest-config`: shared Vitest browser-mode settings for testing React in real Chrome                                                                                   |
| [`scripts/probe.ts`](scripts/probe.ts)                         | CLI for poking the raw KDS API and recording test fixtures                                                                                                                    |

`@dk-address/*` are the packages we will publish to npm (they stay `private` until they have a build step). Everything named `@repo/*` stays inside this repo.

## Requirements

- Bun 1.4.6-canary.1 or newer. `bun lint` is not in a stable release yet (1.4.5 has only `bun check` and `bun fmt`). Install it with `bun upgrade --canary`.
- Node.js 24+, on `PATH`. The docs build and the Vitest tests run on it.
- Google Chrome, for the browser tests. Playwright uses the installed Chrome; set `CHROME_PATH` to use another binary.

## Getting started

```sh
bun install
bun run dev    # docs at http://localhost:3000/docs; block demos at :3101 (Ant Design) and :3102 (shadcn/ui)
bun run test   # all tests run against recorded KDS responses; no network needed
```

## Commands

| Command                | What it does                                               |
| ---------------------- | ---------------------------------------------------------- |
| `bun run typecheck`    | `bun check` (TypeScript 7) in every package, through turbo |
| `bun run lint`         | `bun lint` (oxlint rules) in every package, through turbo  |
| `bun run test`         | Vitest in every package, through turbo                     |
| `bun run format`       | `bun fmt` (oxfmt style) over the whole repo                |
| `bun run format:check` | `bun fmt --check`, writes nothing, for CI                  |
| `bun run build`        | `turbo run build`                                          |
| `bun run dev`          | `turbo run dev`                                            |

The `oxlint` and `oxfmt` packages are installed only so editor extensions match. Scripts and CI go through Bun (`bun lint` and `bun fmt`), which follows oxlint 1.87 and oxfmt 0.72.

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs format check, lint, typecheck, test and build on Bun canary, with Chrome pinned to version 158 for the browser tests.

## Tests

Anything that renders React runs in real, headless Chrome, with trusted clicks and key presses. There is no jsdom, happy-dom or Testing Library: caret placement, focus, popups and virtualized lists only behave for real in a browser.

Every package tests with [Vitest](https://vitest.dev), on Node. React tests run in [browser mode](https://vitest.dev/guide/browser/), through Playwright. `packages/react` and each block have a `vitest.config.ts` that spreads `browserTest(playwright)` from [`@repo/vitest-config`](packages/vitest-config), which sets up Chrome, the timeouts and ui-sdk's strict mode. `packages/client` and `packages/core` render nothing, so their tests run on Node without a browser.

- Render with `render()` from `vitest-browser-react` and find elements by role and name (`getByRole("combobox", { name: "Address" })`). Enter text with `locator.fill()`, press keys with `userEvent.keyboard("{ArrowDown}")`, and wait with `expect.element()` or `expect.poll()`. A stuck wait fails with its own message before the 5 s test timeout.
- When a test fails, Vitest prints a timeline of its steps and saves a screenshot to `.vitest/attachments/`. When an element can't be found, it prints the page's accessibility tree. Run `bun run test -- --browser.headless=false` in a package to watch the tests run.
- `toMatchAriaInlineSnapshot()` compares the accessibility tree against a snapshot written into the test. Update snapshots with `bun run test -- --update`, then review the diff.
- ui-sdk's strict mode is on, so a ui-sdk development warning fails the run.

Run tests with `bun run test`, through turbo or inside a package. Vitest needs `node` on `PATH`: under Bun its worker pool doesn't start.

Every test answers KDS requests from recorded fixtures (`fixtureFetch()` from [`@repo/kds-fixtures`](packages/kds-fixtures/src/index.ts)), so nothing touches the network.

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

## Blocks

`blocks/<name>` are copy-paste integrations for component libraries, shown in the docs' "Blocks" section. Each is a private workspace package with the library as its own dependency, tests against the recorded KDS fixtures, and a demo page served by `bun run dev` (Ant Design on :3101, shadcn/ui on :3102).

The docs never depend on a block or its library. They show the block's source with `<include>` and embed its demo in an iframe: the block's dev server while developing, and in the build a static copy that [`apps/docs/scripts/copy-blocks.ts`](apps/docs/scripts/copy-blocks.ts) puts in `public/blocks/<name>/`.

To add a block, copy `blocks/antd`, swap the library and give its dev server a free port. Then register it in [`block-preview.tsx`](apps/docs/src/components/blocks/block-preview.tsx), `copy-blocks.ts` and [`apps/docs/turbo.json`](apps/docs/turbo.json) (so the docs build waits for the block's build).

## Exploring the KDS API

[`scripts/probe.ts`](scripts/probe.ts) calls `https://adressevaelger.dk` directly, without the wrapper, so you see what KDS really returns. It's for humans and agents alike: check a quirk before relying on it, and record fixtures for tests.

```sh
bun scripts/probe.ts search "Vesterbrogade 28 1620"
bun scripts/probe.ts search "Vesterbrog" --kind accessAddress --param kommunekode=0101
bun scripts/probe.ts get address 0a3f50a1-919f-32b8-e044-0003ba298018 --shape
bun scripts/probe.ts get street 60c6e9dd-9655-4d19-8df8-648ad40c1baf --house-numbers --save packages/kds-fixtures/src/fixtures/street-house-numbers.json
```

Flags: `--kind`, `--param key=value`, `--raw`, `--shape`, `--save <file>`, `--n <rows>` and `--token`. The file's header has the full usage. After saving a fixture, add it to [`packages/kds-fixtures/src/fixtures.ts`](packages/kds-fixtures/src/fixtures.ts) so tests (including the browser bundle) can load it by name. What we've learned so far is in [`docs/kds-api.md`](docs/kds-api.md). The parts users notice while typing are also on the docs site's "How KDS searches" page ([`apps/docs/content/docs/kds-api.mdx`](apps/docs/content/docs/kds-api.mdx)).
