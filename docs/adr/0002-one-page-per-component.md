# ADR-0002: Give a component one docs page, with a demo for each feature

- **Status:** Accepted
- **Area:** Docs
- **Date:** 2026-12-01

## Context

`AddressInput`'s docs were spread over seven pages: the parts in a guide, the props in a reference page, the keyboard table in the guide and the styling attributes in another guide. Each page had one demo, and later sections pointed back at it ("switch in the demo above"), while How it works, which explains the core idea, had none. We compared this with ui-sdk's docs, where one page per component carries a demo, a tree of the parts, a section per feature with its own demo and caption, the styling hooks, the API reference and the keyboard.

## Decision

Document a component on one page: a tree of its parts, a section per feature with its own demo, the styling hooks, the keyboard and the API reference. Give every demo a caption that says what to try and what happens. Keep guides for tasks that span the component, like styling, fields and forms.

## Consequences

- A feature's prose, demo and props are in one place. The props tables stay generated from the types.
- Every `DemoPreview` and `BlockPreview` has a caption. Captions are tried against the real API when they're written, which is how we found that the "type 28, pick the house number" walkthrough never worked.
- Feature demos share one styled field (`DemoField`), so a demo's code shows only the feature it's about.
- The page is long, and the table of contents has to carry it.

## Alternatives considered

- **Separate guide and reference pages**, Fumadocs' usual layout. It splits what readers need together, and kept doing so as features were added.
- **ui-sdk's top-level sections** (Docs, Components, Guides). They suit a site with hundreds of pages; ours has about twenty, so one sidebar is enough.

## References

- [#18](https://github.com/Dyrhoi/dk-address/pull/18), which restructured the docs
- `apps/docs/content/docs/address-input.mdx`, `apps/docs/src/components/demos/demo-preview.tsx`
- `AGENTS.md`, "Docs site": the rules on component pages and captions
