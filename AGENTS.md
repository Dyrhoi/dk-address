<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": true` in the root `turbo.json` or `turbo.jsonc` to opt in; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

# Project notes

## Dependencies

A dependency used by more than one workspace gets an exact version (no `^` or `~`) in the root `package.json` catalog (`workspaces.catalog`), and each workspace lists it as `"catalog:"`. Move a dependency there as soon as a second workspace adds it. Keep `tailwindcss` and `@tailwindcss/vite` on the same version. `peerDependencies` keep their ranges. After editing a manifest, run `bun install` and commit `bun.lock`.

## KDS Adressevælger API

Before relying on how the KDS API behaves, check it with the probe CLI. It calls `https://adressevaelger.dk` directly, without our wrapper:

- `bun scripts/probe.ts search "<text>" [--kind address|accessAddress] [--param key=value]`
- `bun scripts/probe.ts get <address|accessAddress|street> <id> [--units|--house-numbers] [--shape]`
- `--save <file>` records a response as a test fixture in `packages/adressevaelger/test/fixtures/`. Then add it to `packages/adressevaelger/test/fixtures.ts` (static imports, so the browser bundle has it too).

Known quirks are in `apps/docs/content/docs/kds-api.mdx`. Update that page when you find a new one.

## ui-sdk

`<AddressInput>` (`packages/adressevaelger/src/react/address-input.tsx`) is built on ui-sdk's Autocomplete, but ui-sdk is an implementation detail: never export ui-sdk components, names or entry points from the package, and keep the docs app free of direct ui-sdk imports.

Before changing that code, follow the ui-sdk skill (`.claude/skills/ui-sdk`) and read `packages/adressevaelger/node_modules/@ui-sdk/react/docs/llms.txt`. To build a new part, also search `docs/core.md` there by heading, and read `rendering.md` next to it.

## Blocks

`blocks/<name>` are copy-paste integrations for component libraries (Ant Design and shadcn/ui so far). In docs prose, call them "Ant Design" and "shadcn/ui"; `antd` is only the package name. Each is its own private workspace package with its own dependencies, tests and demo page. The docs app must never depend on a block or its library: it shows the block's source with `<include>` and iframes the demo (dev: the block's dev server; build: `apps/docs/scripts/copy-blocks.ts` copies `blocks/<name>/dist` into `public/blocks/<name>/`). Register a new block in `apps/docs/src/components/blocks/block-preview.tsx`, `apps/docs/scripts/copy-blocks.ts` and `apps/docs/turbo.json`.

## Tests

Test anything that renders React in real Chrome with Bun.WebView, through `@repo/browser-test` (`packages/browser-test`): a `test/browser/index.html` page, scenarios in `test/browser/scenarios.tsx` mounted with `mountScenarios()`, and a `test/*.test.ts` that calls `testPage(page)` at the top level (it registers the setup hooks) and `open("<scenario>")` per test. Run tests with `bun run test` (turbo) or `bun test` inside a package, never a bare `bun test` at the root: that skips each package's `bunfig.toml`. Never add jsdom, happy-dom or Testing Library, even where the ui-sdk skill's testing reference suggests them. Use `press()` for keys (`type()` inserts text without `keydown`). Locally Bun finds an installed Chrome; CI pins Chrome and passes it as `BUN_CHROME_PATH` (a `passThroughEnv` of the `test` task in `turbo.json`).
