---
"@dk-address/core": patch
---

Fix the field getting stuck when a search or lookup is cut short:

- Picking an address while a search is still out no longer leaves `status` at `"loading"`, so `data-loading` and the status text clear.
- `selectById()` closes the list and ends any search, even when it fails, and replaces a pick whose address is still loading instead of leaving it at `"loading"`.
- With `fields`, a `selectById()` that fails or finds no address shows the fields, like a failed pick, so the address can be typed by hand.
- `destroy()` settles the search or pick it cancels, since the store can be used again afterwards, as `AddressInput` does inside React's `<Activity>`.
- After a pick, long text in the search field no longer cuts off the postal code it searches in.
