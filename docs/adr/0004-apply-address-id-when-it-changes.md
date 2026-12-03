# ADR-0004: Apply an address id only when it differs from the last one set or reported

- **Status:** Accepted
- **Area:** Packages
- **Date:** 2026-12-03

## Context

ADR-0003 gave `<dk-address>` an `addressId` that form libraries bind to, and said `AddressInput` would get the same names. Binding it both ways has a loop: editing the text after a pick reports `""`, and the form library or framework writes that `""` back a moment later. `<dk-address>` emptied the field on any `""`, so binding it as the Vue example does wiped the text the user was typing. A React prop has the same loop, and React developers expect a controlled prop to be applied on every render.

## Decision

`AddressInput`, `useAddressAutosuggest` and `<dk-address>` apply a new `addressId` only when it differs from the last id they set or reported, `""` included. Applying it fills the field from KDS, or empties it for `""`.

## Consequences

- Binding `addressId` to the change callback or event works both ways without touching what is being typed, in every framework.
- A parent that ignores `onAddressIdChange` and keeps passing an old id doesn't overwrite the text either.
- `addressId` isn't strictly controlled. A parent can't put back the id it last passed by passing it again, and passing `""` doesn't empty typed text that never had an id. `clear()`, a form reset or a new id does.
- In React, an id is only applied when the prop changes, so only a remount (such as StrictMode's) needs to forget an unfinished lookup. `useAddressId` does that in its unmount cleanup.
- An unknown id fills nothing and reports nothing, so the parent keeps the id it set while the field stays empty.

## Alternatives considered

- **Strict control:** apply `addressId` on every render, as React does for `value`. Every keystroke after a pick would report `""`, and a parent that hasn't caught up would fill the old address back in over the text.
- **Empty on any `""`, compare only non-empty ids**, as `<dk-address>` first did. Binding both ways then wipes the text on the first edit after a pick.

## References

- `packages/react/src/use-address-id.ts`, `packages/web/src/elements.ts` (`setAddressId`)
- `packages/react/test/react.test.tsx` and `packages/web/test/web.test.ts`, the tests that write the reported id back
- ADR-0003, which named `addressId`, `defaultAddressId` and the change event
- Issue #23
