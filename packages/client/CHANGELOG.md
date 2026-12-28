# @dk-address/client

## 0.2.1

No changes in this release.

## 0.2.0

### Minor Changes

- [#32](https://github.com/Dyrhoi/dk-address/pull/32) [`291de1e`](https://github.com/Dyrhoi/dk-address/commit/291de1ee4be204836c94e48f08374330ca2b5684) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - Give municipality codes a type of their own, fail a lookup of one item KDS doesn't have, and export from each package what its API refers to (ADR-0006). This release breaks code that checks a lookup for `null`, passes municipality codes as numbers or without their leading zero, or imports the old names:

  - **A lookup of one item rejects with `not-found`** when KDS has nothing with the id, instead of resolving `null`, so `getAddress`, `getAccessAddress` and `getStreet` resolve with the item itself. An id that isn't a UUID does the same without a request, instead of rejecting with KDS' 400. A list that finds nothing is still `[]`. Ids are still strings, and one in upper case now finds its address.
  - **`MunicipalityCode`** is one of the 99 four-digit codes KDS answers with. `municipalityCodes` and `municipality-codes` take only those (`"0101"`, not `"101"` or `101`), `Place.municipalityCode` is one, and `isMunicipalityCode()` checks a string from elsewhere.
  - **New names**: `AdressevaelgerClient` is `AddressClient`, and `AdressevaelgerError` is `AddressClientError`.
  - **DAR's own fields are only in `raw`**: `statusCode`, `validFrom`, `validTo`, `registeredFrom` and `registeredTo` are gone from `Address` and `AccessAddress`.
  - **`@dk-address/react` and `@dk-address/web` export what they use**: `createClient`, `AddressClientError`, `isMunicipalityCode` and every client and core type their API refers to. `@dk-address/client` no longer exports its request helpers (`sanitizeQuery`, `normalizeMunicipalityCode`, `isAbortError`, the `normalize…` functions, `MAX_LIMIT`, `MAX_QUERY_LENGTH`, `DEFAULT_TOKEN` and `DEFAULT_BASE_URL`), and `@dk-address/core` no longer exports its house number matching and text slots.
  - **`<dk-address>` types its events on the element**, in `DkAddressElementEventMap`. Only `addressselect` and `addressidchange`, which bubble, are added to every element's events; `statechange` is typed on the field alone.

- [#32](https://github.com/Dyrhoi/dk-address/pull/32) [`291de1e`](https://github.com/Dyrhoi/dk-address/commit/291de1ee4be204836c94e48f08374330ca2b5684) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - Type the pick by the field's `kind`, and check everything the types promise (ADR-0006). This release breaks code that reads the details, `selectById()` or `fetchDetails`:

  - **`onSelect` gets a finished pick.** Its `selection.details` is always set: an `Address` by default, an `AccessAddress` with `kind: "accessAddress"`. `AddressInput`, `useAddressAutosuggest`, `createAddressAutosuggest` and the Ant Design block are typed by `kind`.
  - **`fetchDetails` is gone**, and with it `fetch-details` on `<dk-address>`. The details are always looked up.
  - **`Selection` is a union on `status`**: `"loading"`, `"success"` with `details`, or `"error"` with `error`. The other two are `null`.
  - **`Address` is flat.** The street, house number, postcode, municipality and position sit on it, as on `AccessAddress`; both extend `Place`. `address.accessAddress` is now `address.accessAddressId`, and KDS' `husnummer` stays in `raw.husnummer`.
  - **One postcode shape**: `postal: { code, name }` on addresses, access addresses, streets and street suggestions, instead of `postalCode` and `postalDistrict`. The postcode's DAR id is in `raw`.
  - **Errors say why.** `AddressClientError` has a `reason`: `network`, `not-found`, `rejected` or `invalid-response`. The client's methods reject with one, or with an `AbortError`.
  - **KDS' answers are checked.** One that lacks a field the types promise rejects with `invalid-response`, instead of passing on `undefined` or `""`. A search with no hits gives no suggestions, and a batch lookup that finds none gives `[]`.
  - **`selectById()` resolves with a result**: `status: "success"` with the `selection`, `"error"` with the `error` (`reason: "not-found"` for an id KDS doesn't know), or `"cancelled"`, instead of a selection or `null`.
  - **`searchField` needs `fields`**, and a `limit` that isn't an integer from 1 to 200, or a municipality code it doesn't know, throws a `RangeError` when it's set.
  - **`addressInputOptions()`** in `@dk-address/react` keeps a field's options in one typed object. `useAddressFields()` now takes those options instead of the definition, and `useAddressInput(options)` is typed by them; both throw when the options aren't their `AddressInput`'s.
  - **`addressselect`** on `<dk-address>` carries a `LoadedSelection`, so `event.detail.details` is always set.

## 0.1.4

No changes in this release.

## 0.1.3

No changes in this release.

## 0.1.2

No changes in this release.

## 0.1.1

No changes in this release.

## 0.1.0

### Minor Changes

- [#6](https://github.com/Dyrhoi/dk-address/pull/6) [`75316df`](https://github.com/Dyrhoi/dk-address/commit/75316dfdd0dfe72d81fbfd322468e742771546ef) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - First release on npm.
