---
"@dk-address/core": patch
---

Add `addressFields()`, which splits a picked address into the fields your form has. Each field holds an unbroken stretch of street, house number, floor, door, supplementary town name, postal code and city, and TypeScript rejects a definition that breaks that order.

Pass a definition to `createAddressAutosuggest` as `fields` and the store fills them after a pick, shows them when search or the details lookup fails, and clears `selection` once a field is edited. With `searchField`, the input turns into the field holding the street. Without `fields`, the store works as before.
