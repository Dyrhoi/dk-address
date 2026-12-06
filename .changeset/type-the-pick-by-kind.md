---
"@dk-address/client": minor
---

Type the pick by the field's `kind`, and check everything the types promise (ADR-0006). This release breaks code that reads the details, `selectById()` or `fetchDetails`:

- **`onSelect` gets a finished pick.** Its `selection.details` is always set: an `Address` by default, an `AccessAddress` with `kind: "accessAddress"`. `AddressInput`, `useAddressAutosuggest`, `createAddressAutosuggest` and the Ant Design block are typed by `kind`.
- **`fetchDetails` is gone**, and with it `fetch-details` on `<dk-address>`. The details are always looked up.
- **`Selection` is a union on `status`**: `"loading"`, `"success"` with `details`, `"not-found"` when KDS no longer has the picked address, or `"error"` with `error`. The others are `null`.
- **`Address` is flat.** The street, house number, postcode, municipality and position sit on it, as on `AccessAddress`; both extend `Place`. `address.accessAddress` is now `address.accessAddressId`, and KDS' `husnummer` stays in `raw.husnummer`.
- **One postcode shape**: `postal: { code, name }` on addresses, access addresses, streets and street suggestions, instead of `postalCode` and `postalDistrict`. The postcode's DAR id is in `raw`.
- **Errors say why.** `AddressClientError` has a `reason`: `network`, `rejected` or `invalid-response`. The client's methods reject with one, or with an `AbortError`. Finding nothing isn't an error: a lookup resolves `null` or `[]`.
- **KDS' answers are checked.** One that lacks a field the types promise rejects with `invalid-response`, instead of passing on `undefined` or `""`. A search with no hits gives no suggestions, and a batch lookup that finds none gives `[]`.
- **`selectById()` resolves with a result**: `status: "success"` with the `selection`, `"not-found"` for an id KDS doesn't know, `"error"` with the `error`, or `"cancelled"`, instead of a selection or `null`.
- **`searchField` needs `fields`**, and a `limit` that isn't an integer from 1 to 200, or a municipality code it doesn't know, throws a `RangeError` when it's set.
- **`addressInputOptions()`** in `@dk-address/react` keeps a field's options in one typed object. `useAddressFields()` now takes those options instead of the definition, and `useAddressInput(options)` is typed by them; both throw when the options aren't their `AddressInput`'s.
- **`addressselect`** on `<dk-address>` carries a `LoadedSelection`, so `event.detail.details` is always set.
