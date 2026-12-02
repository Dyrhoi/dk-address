# ADR-0003: Ship the field as web components in @dk-address/web, on ui-sdk's parts under our own tags

- **Status:** Accepted
- **Area:** Packages
- **Date:** 2026-12-02

## Context

DAWA's `dawa-autocomplete2` was a ready-made field for plain JavaScript, and it still had about 7,100 npm downloads a month after DAWA shut down, against about 840 for `@dk-address/react`. Sites without React (server-rendered forms, WordPress, Vue, Svelte) only had `@dk-address/core`, where the list, the keyboard and the ARIA are theirs to build. ui-sdk ships the same Autocomplete behaviour as custom elements in `@ui-sdk/web`, and `createParts` defines its parts under any tag names.

## Decision

Publish `@dk-address/web`: custom elements named `<dk-address>`, `<dk-address-input>` and so on, one per part of `AddressInput`, built with `createParts` from ui-sdk's Autocomplete primitive and driven by the `@dk-address/core` store. Never define or document `ui-*` tags, ui-sdk names or entry points from it. Ship a self-contained ES module (`dist/dk-address.js`) beside the npm build, so a page can load it from a CDN with one `<script>` tag.

## Consequences

- One codebase gives the field to every framework and to plain HTML. The behaviour stays in `core`, and ui-sdk does the keyboard, focus, ARIA and popup positioning, as it does for React.
- The parts mirror `AddressInput`'s: Label, Control, Input, Clear, Popup, Status, Empty, List and Item. A page builds the field from them, with its own text and styles. The element generates the items itself, with `data-type` like `AddressInput.Item`.
- HTML forms get what React apps do with a few lines of code: `id-name` submits the picked address's id from a hidden input, and `default-address-id` fills in an edit form and comes back on a form reset. No JavaScript is needed for either.
- Form libraries bind to the picked id. `address-id` and its `addressId` property hold the current id, and setting either fills the field. `addressidchange` fires when it changes. `default-address-id` is the starting id, restored on a reset. This follows ui-sdk's split between `value` and `default-value`, and `AddressInput` is to get the same names. The element's `value` stays the text, as in React, so a form can still submit a typed address when KDS is down.
- `fields` (floor, door, postcode and city in their own inputs) isn't in the first version.
- Readers copy a styled field from the plain HTML block (`blocks/html`), and "Use it without React" is the elements' reference, so the starter styles live in one place.
- `<dk-address>` is ui-sdk's root element for our tags, so it also has the Autocomplete's own attributes, like `name`, `required` and `auto-highlight`. The ones the store decides (`default-value`, `filter`, `items` and the like) are turned off, and its `value` is read-only in our docs.
- We rely on ui-sdk's `createParts` hooks (`kinds`, `properties`, `options`, `render`) and set `value`, `open` and `status` on the element to control it, like ui-sdk's own async example. A change in those hooks during ui-sdk's beta breaks this package, and its browser tests are what catch it.
- The browser bundle is about 210 KB minified, 75 KB gzipped (ui-sdk 0.1.0-beta.20), most of it ui-sdk's popup, positioning and sheet code.
- The package shares the version of the other three (`fixed` in `.changeset/config.json` already covers `@dk-address/*`).

## Alternatives considered

- **Use ui-sdk's ready-made `<ui-autocomplete>` elements inside ours.** Pages would write `ui-*` tags, which makes ui-sdk part of our API, the same reason `@dk-address/react` doesn't re-export its components.
- **One element that generates all its markup from attributes** (`<dk-address label="Adresse">`). It's shorter to write, but a page couldn't place the clear button, add an icon or move the popup, and it would differ from the React parts the docs already explain.
- **Wrap an existing `<input>`, as `dawa-autocomplete2` did.** It's the closest to what DAWA users had, but the popup, list and status still need markup, so the element would have to create hidden parts of its own.
- **A package per framework** (`@dk-address/vue`, `@dk-address/svelte`). Custom elements work in all of them, so wait until someone asks for one.

## References

- `packages/web/src/elements.ts`, `packages/web/test/web.test.ts`
- `apps/docs/content/docs/guides/vanilla.mdx`, where the elements are documented with the core store
- `AGENTS.md`, "Packages" and "ui-sdk": the rules on framework code and on keeping ui-sdk out of the API
