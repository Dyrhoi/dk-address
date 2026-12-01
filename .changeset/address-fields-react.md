---
"@dk-address/react": patch
---

`AddressInput` and `useAddressAutosuggest` take `fields` and `searchField`, and the new `useAddressFields(fields)` gives your own inputs the props for each field. `useAddressInput()` adds `expand()`, and `addressFields` is exported from `@dk-address/react` too. Without `fields`, nothing changes.
