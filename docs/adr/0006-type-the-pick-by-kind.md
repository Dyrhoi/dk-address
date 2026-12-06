# ADR-0006: Type the pick by its search kind, and let no type promise more than the code checks

- **Status:** Accepted
- **Area:** Packages
- **Date:** 2026-12-06

## Context

ADR-0005 made the public types our own, but an audit of them before anyone depends on the packages found that they often said less than the code knew, or more than it checked. With `kind: "address"` only an `Address` can finish a pick, yet `selection.details` was `Address | AccessAddress | null` even inside `onSelect`, which only runs once the details are loaded. Apps and our own docs narrowed it back by hand five times (`details.type === "address" ? details.accessAddress : details`). `postalCode` was a string on `Street` and an object on `AccessAddress`. `searchField` without `fields` compiled and did nothing. Errors were `unknown`, a stale id and a failed request both came back from `selectById` as `null`, and the client cast KDS' responses to our types without looking at them, filling gaps with `""`.

Smaller gaps went the same way. An id that wasn't a UUID made the client throw KDS' 400, while an unknown one gave `null`. Municipality codes were `string | number`, checked only for having one to four digits. The main types were named after KDS (`AdressevaelgerClient`) and carried DAR's status codes and validity dates, which no other provider would fill. `@dk-address/react` exported the props but not every type they refer to, while `client` and `core` exported helpers only our own packages use. `<dk-address>` put its events in the global `HTMLElementEventMap`, typing `statechange` on every element of the page.

## Decision

Carry the search kind as a type parameter from the options to the selection, the callbacks and `selectById`, and make every type a union where the value depends on a status or an option, so code never checks for `null` where the status already says the value is there. Make no type claim the code doesn't check: the client validates what it reads from KDS, and a response it can't read is an error, never a value typed wrong. When KDS has nothing, a list comes back empty, and a lookup of one item fails with `not-found`, so what it gives is never `null` to check. Each package exports exactly what its API refers to.

## Consequences

- `kind` is a type parameter (`"address"` when left out, as at runtime). `selection.details`, `onSelect`, `onAddressIdChange` and `selectById` are typed by it: `Address` for `address`, `AccessAddress` for `accessAddress`, the union only when the kind isn't known until runtime.
- `Selection` is a union on `status`: `details` is non-null exactly when it's `success`, and `error` exactly when it's `error`. `onSelect` gets the `success` case. `fetchDetails` is gone: a pick always looks up its address, which is what made the "success without details" state possible.
- `AutosuggestState` is a union on the search `status` in the same way.
- Errors are one class, `AddressClientError`, with a `reason`: `network`, `not-found`, `rejected` (KDS answered with an error) or `invalid-response`.
- A list that finds nothing is `[]`: a search, and the lookups of several ids, which leave out the ones KDS doesn't know. A lookup of one item (`getAddress`, `getAccessAddress`, `getStreet`) resolves with the item or rejects with `not-found`, without a request for an id that isn't a UUID, which KDS would answer with a 400. Code that stores an id it knows exists reads the result without a null check. In the field, `selectById` and a pick whose address KDS no longer has end in `error` with `reason: "not-found"`, which doesn't mark the search as failed.
- Ids are strings, as they come from forms, URLs and databases. The client lowercases them, as KDS writes them, so an id stored in upper case finds its address, and lookups of several ids keep their order.
- `Address` and `AccessAddress` share their fields through `Place`, so code reads `streetName`, `postal` or `position` on either without narrowing. An address keeps its access address's id as `accessAddressId`; the rest of the access address is in `raw`.
- Every type that has a postal area has it as `postal: { code, name }`. DAR's id for the postal code, its status codes and its validity dates move to `raw`, under ADR-0005's rule that a field is public only if any provider would fill it.
- Options that only work together are typed together: `searchField` needs `fields`. `addressInputOptions()` in `@dk-address/react` keeps one typed options object for `<AddressInput>`, `useAddressInput()` and `useAddressFields()`, the way React Query's `queryOptions` does. The hooks check at runtime that they got the field's own kind and fields, so the types they return are checked rather than asserted.
- `MunicipalityCode` is the union of the 99 codes KDS answers with: the 98 municipalities, and `"0411"` for Christiansø, which belongs to none. `municipalityCodes` takes only those, as written in DAR, and `isMunicipalityCode()` checks a string from elsewhere. A response with a code outside the list is `invalid-response`, so if the municipalities ever change, lookups there fail until we release the new list. That has last happened in 2007.
- The store checks `limit` and `municipalityCodes` when it's created or its options change, and throws a `RangeError` there: they're the app's code, not data, so a mistake in them never shows up later as a failed search.
- Each response goes through hand-written checks in `normalize.ts`, without a schema library. They check only the fields we read; `raw` stays "KDS' object as it came" (ADR-0005).
- The client's names are its own, not KDS': `AddressClient` and `AddressClientError`.
- `@dk-address/react` and `@dk-address/web` export every client and core type their API refers to, `createClient` and `AddressClientError`, so an app installs one package. What only our packages use moves to `@dk-address/client/internal` (request errors, query cleaning, limits), which isn't documented and can change in any release, or stays unexported (`core`'s house number matching and text slots).
- `<dk-address>` types its events on the element, in `DkAddressElementEventMap`. The global `HTMLElementEventMap` keeps only the two that bubble, `addressselect` and `addressidchange`, which a form around the field hears too.
- It breaks every package's API, in one 0.x minor release, while nobody depends on them yet.

## Alternatives considered

- **Keep the general types and document the narrowing.** No breaking change, but every app repeats the narrowing we found in our own docs, and the null checks hide real states (a lookup that failed) among impossible ones.
- **Keep `fetchDetails: false`, with a second type parameter.** It saves one request of about 100 ms per pick, which nothing in the docs or blocks used, at the cost of a second variant of every type the selection reaches.
- **Validate with a schema library (zod, valibot).** Less code to write, but a runtime dependency in `@dk-address/client` and in the web component's bundle, for a handful of fields.
- **A lookup of one item resolving `null` when KDS has nothing, and a `not-found` status in the field.** Finding nothing stopped being a failure, but every caller that stored an id and knew it existed had to check for `null`, and the field had a fifth status for what an app handles like a failed lookup. A list is different: empty is an answer, not a failure.
- **Branded ids (`AddressId`, `AccessAddressId`), with `parseAddressId()` for ids from elsewhere.** They stopped an access address id from reaching `getAddress`, but every stored id had to be parsed, and our own tests needed a cast for each id they wrote. The mistake they caught costs a `not-found` error, and `kind` already types which id an app holds.
- **`MunicipalityCode` as a four-digit string.** It would survive a municipal reform, but it would take `"9999"` and tell nothing an editor could complete. Numbers and unpadded codes (`101`) go too: one spelling, the one KDS returns. Unlike ids, codes are written in the app's code, so a literal list needs no parsing.

## References

- ADR-0004, whose id API this keeps
- ADR-0005, whose types this tightens
- `packages/client/src/types.ts`, `municipalities.ts`, `errors.ts`, `normalize.ts`, `internal.ts`; `packages/core/src/store.ts`; `packages/react/src/options.ts`; `packages/web/src/elements.ts`
