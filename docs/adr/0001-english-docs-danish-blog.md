# ADR-0001: Write the docs in English, and keep a Danish blog for search

- **Status:** Accepted
- **Area:** Docs
- **Date:** 2026-12-01

## Context

The docs site was written in Danish ([#12](https://github.com/Dyrhoi/dk-address/pull/12)), because the people who search for the packages are Danish developers, many of them replacing DAWA. In practice the Danish prose translated API terms the code never uses (`lager` for `store`, `hul` for `slot`, `rod` for root), so readers had to translate back to find the API. The code, the package READMEs, the npm metadata and the reference generated from TSDoc were English anyway, so the site was already mixed, and even Danish readers found it harder to read than English docs.

## Decision

Write the docs under `/docs` in English. Keep the landing page and a blog under `/blog` in Danish, for the pages people reach by searching in Danish: moving off DAWA, and how dk-address compares with KDS' own component.

## Consequences

- The prose uses the code's own words, so an identifier can be the subject of a sentence and readers search the docs with the names they see in their editor.
- Each page is in one language, picked by its path. The path sets `lang`, `og:locale` and Fumadocs' own UI text, and search covers the English docs only.
- Posts are dated snapshots. They link into the English docs for the API instead of repeating it, so a breaking 0.x release doesn't leave stale code in Danish.
- Blog slugs are Danish, like the posts. Every other slug stays English.
- Someone who arrives from a Danish search and reads past the post lands on English pages. We accept that: the people integrating the packages read English docs for every other library they use.
- Pages that moved (the DAWA guide, the KDS comparison) redirect from their old URLs.

## Alternatives considered

- **Keep everything in Danish.** One language across the site, but the API vocabulary doesn't translate well, and the generated reference stays English regardless.
- **Both languages on every page**, with Fumadocs' i18n. Every docs change would have to be made twice, which a project this size won't keep up.
- **A Danish migration guide inside `/docs`.** It would put a Danish page inside English navigation and search, and mix languages in one sidebar.

## References

- [#18](https://github.com/Dyrhoi/dk-address/pull/18), which made the split
- `apps/docs/src/lib/shared.ts` (`localeOf()`), `apps/docs/src/routes/docs/$.tsx` (`moved`)
- `AGENTS.md`, "Docs site": the rule on which pages are in which language
