# ADR-0005: Keep the public types our own, whatever the provider

- **Status:** Accepted
- **Area:** Packages
- **Date:** 2026-12-05

## Context

When DAWA closed, every app that read DAWA's fields (`vejnavn`, `husnr`, `etage`, `dør`, `postnr`) had to be rewritten for KDS' shapes (`husnummer.vejnavn`, `husnummertekst`, `etagebetegnelse`, `husnummer.postnummer.postnr`). KDS' own component hands apps its response format too, so the next change in KDS' API, or the next provider, would mean another rewrite. The landing page now says it won't for our users ("Typet, og klar til næste skifte"), so the promise needs to hold.

## Decision

The types `@dk-address/client` exports are our own, with English names, and `normalize.ts` maps KDS' responses to them. KDS' response shapes stay in `raw.ts` and reach users only through `raw`.

## Consequences

- A change in KDS' responses, or a move to another provider, is handled in `normalize.ts` and ships as a package update. Code that reads `floor`, `door` or `accessAddress.postalCode` keeps working.
- A field goes into the public types only if we'd fill it from any provider. A field only KDS has stays in `raw` until we decide it belongs there.
- `raw` isn't covered: code that reads it reads KDS' format and changes with it. The docs call it "KDS' object as it came".
- Every response goes through a mapping layer, with fixtures and tests to keep it right.

## Alternatives considered

- **Pass KDS' responses through, typed.** Less code, and `raw.ts` already has the types. But every change in KDS' API, and the next move like the one from DAWA, would reach our users' code.
- **Our own types, with KDS' Danish names.** Familiar to people who know KDS, but it ties the names to one provider's vocabulary, and the rest of the code and docs are in English.

## References

- `packages/client/src/types.ts`, `raw.ts` and `normalize.ts`
- The "Typet, og klar til næste skifte" feature on the landing page (`apps/docs/src/components/landing/landing-features.tsx`)
- The DAWA-to-KDS field table in `apps/docs/content/blog/skift-fra-dawa.mdx`
