# ADR-0006: Type the pick by its search kind, and let no type promise more than the code checks

- **Status:** Accepted
- **Area:** Packages
- **Date:** 2026-12-06

## Context

ADR-0005 made the public types our own, but an audit of them before anyone depends on the packages found that they often said less than the code knew, or more than it checked. With `kind: "address"` only an `Address` can finish a pick, yet `selection.details` was `Address | AccessAddress | null` even inside `onSelect`, which only runs once the details are loaded. Apps and our own docs narrowed it back by hand five times (`details.type === "address" ? details.accessAddress : details`). `postalCode` was a string on `Street` and an object on `AccessAddress`. `searchField` without `fields` compiled and did nothing. Errors were `unknown`, a stale id and a failed request both came back from `selectById` as `null`, and the client cast KDS' responses to our types without looking at them, filling gaps with `""`.

## Decision

Carry the search kind as a type parameter from the options to the selection, the callbacks and `selectById`, and make every type a union where the value depends on a status or an option. Make no type claim the code doesn't check: the client validates what it reads from KDS, and a response it can't read is an error, never a value typed wrong.

## Consequences

- `kind` is a type parameter (`"address"` when left out, as at runtime). `selection.details`, `onSelect`, `onAddressIdChange` and `selectById` are typed by it: `Address` for `address`, `AccessAddress` for `accessAddress`, the union only when the kind isn't known until runtime.
- `Selection` is a union on `status`: `details` is non-null exactly when it's `success`, and `error` exactly when it's `error`. `onSelect` gets the `success` case. `fetchDetails` is gone: a pick always looks up its address, which is what made the "success without details" state possible.
- `AutosuggestState` is a union on the search `status` in the same way.
- Errors are one class, `AdressevaelgerError`, with a `reason`: `network`, `rejected` (KDS answered with an error), `invalid-response` or `not-found`. Search errors can't be `not-found`, and their type says so. `selectById` resolves to `success`, `error` or `cancelled` instead of `null`.
- `Address` and `AccessAddress` share their fields through `Place`, so code reads `streetName`, `postal` or `position` on either without narrowing. An address keeps its access address's id as `accessAddressId`; the rest of the access address is in `raw`.
- Every type that has a postal area has it as `postal: { code, name }`. DAR's id for the postal code moves to `raw`, under ADR-0005's rule that a field is public only if any provider would fill it.
- Options that only work together are typed together: `searchField` needs `fields`. `addressInputOptions()` in `@dk-address/react` keeps one typed options object for `<AddressInput>`, `useAddressInput()` and `useAddressFields()`, the way React Query's `queryOptions` does. The hooks check at runtime that they got the field's own kind and fields, so the types they return are checked rather than asserted.
- The store checks `limit` and `municipalityCodes` when it's created or its options change, and throws a `RangeError` there, so a mistake in the options never shows up later as a failed search.
- Each response goes through hand-written checks in `normalize.ts`, without a schema library. They check only the fields we read; `raw` stays "KDS' object as it came" (ADR-0005).
- It breaks every package's API, in one 0.x minor release, while nobody depends on them yet.

## Alternatives considered

- **Keep the general types and document the narrowing.** No breaking change, but every app repeats the narrowing we found in our own docs, and the null checks hide real states (a lookup that failed) among impossible ones.
- **Keep `fetchDetails: false`, with a second type parameter.** It saves one request of about 100 ms per pick, which nothing in the docs or blocks used, at the cost of a second variant of every type the selection reaches.
- **Validate with a schema library (zod, valibot).** Less code to write, but a runtime dependency in `@dk-address/client` and in the web component's bundle, for a handful of fields.
- **Branded id types (`AddressId`, `AccessAddressId`).** They would stop an access address id from reaching `getAddress`, but ids also come from forms and storage as strings. Left for a later decision.

## References

- ADR-0005, whose types this tightens
- `packages/client/src/types.ts`, `errors.ts`, `normalize.ts`; `packages/core/src/store.ts`; `packages/react/src/options.ts`
