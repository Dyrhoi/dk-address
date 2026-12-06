<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": true` in the root `turbo.json` or `turbo.jsonc` to opt in; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

# Project notes

## Packages

`@dk-address/client`, `@dk-address/core`, `@dk-address/react` and `@dk-address/web` (`packages/client`, `packages/core`, `packages/react`, `packages/web`) are the packages we publish; `react` and `web` depend on `core`, which depends on `client`. Everything else is private and named `@repo/*`. `client` and `core` stay framework-free: React and ui-sdk code goes in `@dk-address/react`, custom elements and ui-sdk code in `@dk-address/web` (ADR-0003).

The types `@dk-address/client` exports are our own, with English names: `normalize.ts` maps KDS' responses to them, and KDS' shapes (`raw.ts`) reach users only through `raw` (ADR-0005). No type promises more than the code checks: `normalize.ts` validates what it reads, with no casts or `""` fallbacks, and the pick is typed by `kind` (ADR-0006). When KDS has nothing, a list comes back empty, while a lookup of one item, and the field's `selectById()`, fail with `reason: "not-found"` (ADR-0006). `@dk-address/react` and `@dk-address/web` export every type their API refers to; what only our packages use goes in `@dk-address/client/internal`, which isn't documented (ADR-0006).

`AddressInput` and `<dk-address>` share one address id API: `defaultAddressId`, `addressId`, the change callback or event, and `idName` (`useAddressAutosuggest` takes all but `idName`). Each applies a new `addressId` only when it differs from the last id it set or reported, `""` included. Change them together (ADR-0004).

## Decisions

[`docs/adr/`](docs/adr/README.md) holds the architecture decision records (ADRs): one file per decision, with why we made it and what we turned down. Accepted ADRs are binding.

- Before changing how something cross-cutting works, search `docs/adr/` and read the ADR that covers it.
- If a request goes against an accepted ADR, say so and cite it by number before going ahead. If the decision should change, write a new ADR that supersedes it, in the same PR.
- When a PR or a conversation settles a decision that fits "When to write one" in the ADR README, draft an ADR from `docs/adr/template.md` in the same PR. Until it's on `main` it's a draft: if the decision changes on the branch, rewrite it rather than adding a second ADR that supersedes it.
- A rule in this file that comes from an ADR cites it, like `(ADR-0003)`. The rule stays here in a line and the reasons stay in the ADR. Don't copy one into the other.

## Releases

A PR that changes what `@dk-address/client`, `core`, `react` or `web` ship (their `src`, dependencies or exports) adds a changeset in `.changeset/`. Run `bun run changeset`, or write the file by hand. The four share one version (`fixed` in `.changeset/config.json`), so naming one package is enough. We're in 0.x: `patch` for fixes and features, `minor` for breaking changes, never `major`. Changes to docs, blocks or tests don't need one. "Releasing" in `CONTRIBUTING.md` covers the rest.

The docs site goes to production only from a `main` with no pending changesets, so a PR documents its own API change, and a docs change merged while a release is pending goes live with that release (ADR-0007).

In the repo, a published package's `exports` points at `src`; `publishConfig.exports` points at `dist`, and `scripts/release.ts` swaps them when packing. Add new entry points to both.

## Dependencies

A dependency used by more than one workspace gets an exact version (no `^` or `~`) in the root `package.json` catalog (`workspaces.catalog`), and each workspace lists it as `"catalog:"`. Move a dependency there as soon as a second workspace adds it. Keep `tailwindcss` and `@tailwindcss/vite` on the same version. Keep every `@ui-sdk/*` package in the catalog, on one version, even one that only a single workspace uses. `peerDependencies` keep their ranges. After editing a manifest, run `bun install` and commit `bun.lock`.

## KDS Adressevælger API

Before relying on how the KDS API behaves, check it with the probe CLI. It calls `https://adressevaelger.dk` directly, without our wrapper:

- `bun scripts/probe.ts search "<text>" [--kind address|accessAddress] [--param key=value]`
- `bun scripts/probe.ts get <address|accessAddress|street> <id> [--units|--house-numbers] [--shape]`
- `--save <file>` records a response as a test fixture in `packages/kds-fixtures/src/fixtures/`. Then add it to `packages/kds-fixtures/src/fixtures.ts` (static imports, so the browser bundle has it too).

Known quirks are in `docs/kds-api.md`. Add new ones there. When a quirk changes what people see while typing, also update the docs site's "How KDS searches" page (`apps/docs/content/docs/kds-api.mdx`), which is written for users of the packages.

The packages don't wrap KDS' Adressevask (`/vask/`): text becomes an address only through search (ADR-0008).

## Docs site

`apps/docs` is for people using the packages, not for contributors. Keep repo layout, internal dependencies (ui-sdk), test setup and how a block was built out of it; those go in `CONTRIBUTING.md` or `docs/`.

The docs (`content/docs`, served under `/docs`) are in English, like the code, the package READMEs, the npm metadata and everything for contributors (`README.md`, `docs/`, this file). The landing page and the blog (`content/blog`, under `/blog`) are in Danish (ADR-0001). A page is in one language, never both. A post links into the English docs for the API instead of repeating it. `localeOf()` in `apps/docs/src/lib/shared.ts` picks the language by path and sets `lang`, `og:locale` and Fumadocs' own UI text (in Danish in `apps/docs/src/lib/translations.ts`). Search covers the docs only, with Orama's English tokenizer (`apps/docs/src/routes/api/search.ts`). Blog slugs are Danish, like the posts; every other URL slug is English. A post sets `date`, `readingTime` (an estimate in minutes) and `authors` (keys in `blogAuthors` in `apps/docs/src/lib/blog.ts`, which use GitHub avatars) in its frontmatter, and the newest is featured on `/blog`. A post can set `cover` to a drawing in `blogCovers` (`apps/docs/src/components/blog/covers.tsx`): it shows on `/blog` and above the post, and `bun run covers` in `apps/docs` draws it as the post's social card in `public/og/`. Run that again after changing a cover. After a rewrite, a post also sets `updated`: the post shows it and the sitemap uses it, but `date` still decides the order. In posts, don't use "dk-address" as a name in titles or sentences: write "vi", "feltet" or the package you install, like `@dk-address/react`.

In the docs, write sentences with the identifier as the subject ("`AddressInput.Clear` empties the field"), not a translation of it. Text inside the example fields in demos and code samples (labels, placeholders, messages) is Danish, as in a real Danish app; the controls around a demo (toggles, tabs, captions) follow the page's language.

A component gets one docs page: a tree of its parts, a section per feature with its own demo, the styling hooks, the keyboard and the API reference (ADR-0002). Guides cover tasks that span it, like styling, fields and forms. Give every `DemoPreview` and `BlockPreview` a `caption` that says what to try and what happens, and try it against the real API before writing it.

When a docs page moves or merges into another, add its old path to `moved` in `apps/docs/src/routes/docs/$.tsx`, so old links redirect. When a post's slug changes, add the old slug to `moved` in `apps/docs/src/routes/blog/$slug.tsx`, and point links at the new slug instead of through the redirect.

## ui-sdk

`<AddressInput>` (`packages/react/src/address-input.tsx`) and `<dk-address>` (`packages/web/src/elements.ts`) are built on ui-sdk's Autocomplete, but ui-sdk is an implementation detail: never export ui-sdk components, names or entry points from `@dk-address/react`, never define `ui-*` tags or document ui-sdk names in `@dk-address/web` (ADR-0003), and keep the docs app free of direct ui-sdk imports.

Before changing that code, follow the ui-sdk skill (`.claude/skills/ui-sdk`) and read `packages/react/node_modules/@ui-sdk/react/docs/llms.txt`, or `packages/web/node_modules/@ui-sdk/web/docs/llms.txt` for the web components. To build a new part, also search `docs/core.md` there by heading, and read `rendering.md` next to it.

## Blocks

`blocks/<name>` are copy-paste integrations: for component libraries (Ant Design and shadcn/ui so far), and for plain HTML with the web component (`blocks/html`). In docs prose, call them "Ant Design", "shadcn/ui" and "plain HTML"; `antd` is only the package name. Each is its own private workspace package with its own dependencies, tests and demo page. The docs app must never depend on a block or its library: it shows the block's source with `<include>` and iframes the demo (dev: the block's dev server; build: `apps/docs/scripts/copy-blocks.ts` copies `blocks/<name>/dist` into `public/blocks/<name>/`). Register a new block in `apps/docs/src/components/blocks/block-preview.tsx`, `apps/docs/scripts/copy-blocks.ts` and `apps/docs/turbo.json`.

## Tests

Every package tests with Vitest. Test anything that renders React or custom elements in real Chrome through Vitest browser mode: the package's `vitest.config.ts` spreads `browserTest(playwright)` from `@repo/vitest-config` (`packages/vitest-config`), passing `playwright` from the package's own `@vitest/browser-playwright` import. Never add jsdom, happy-dom or Testing Library, even where the ui-sdk skill's testing reference suggests them (`vitest-browser-react` is not Testing Library).

Render React with `render()` from `vitest-browser-react` and custom elements by putting their markup in `document.body`, find elements by role and name, enter text with `locator.fill()` (one `input` event), press keys with `userEvent.keyboard("{ArrowDown}")`, and wait with `expect.element()` or `expect.poll()`. ui-sdk's strict mode is on in every browser test, so a ui-sdk development warning fails the run. Don't add `toMatchScreenshot()` tests yet: reference images differ per OS, and CI (Linux) has no way to get its own.

Run tests with `bun run test`, through turbo or inside a package, never a bare `bun test` (that's Bun's own runner). Vitest needs `node` on `PATH`: under Bun its worker pool doesn't start. Locally Playwright uses the installed Chrome. CI pins Chrome and passes its path as `CHROME_PATH`, which the `test` task in `turbo.json` passes through along with `PLAYWRIGHT_*`.
