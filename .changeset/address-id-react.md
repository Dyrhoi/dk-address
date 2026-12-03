---
"@dk-address/react": patch
"@dk-address/web": patch
---

`AddressInput` gets the address id API of `<dk-address>`. `defaultAddressId` fills the field from a saved id on mount and again when its form resets, `idName` submits the picked address's id from a hidden input, and `addressId` with `onAddressIdChange(id, selection)` binds the id to a form library. `useAddressAutosuggest` takes `addressId`, `defaultAddressId` and `onAddressIdChange` too.

`<dk-address>` no longer empties the text being typed when a framework writes back the `""` that `addressidchange` just reported. Both now apply an id only when it differs from the last one set or reported.
