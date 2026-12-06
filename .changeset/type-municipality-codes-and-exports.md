---
"@dk-address/client": minor
---

Give municipality codes a type of their own, fail a lookup of one item KDS doesn't have, and export from each package what its API refers to (ADR-0006). This release breaks code that checks a lookup for `null`, passes municipality codes as numbers or without their leading zero, or imports the old names:

- **A lookup of one item rejects with `not-found`** when KDS has nothing with the id, instead of resolving `null`, so `getAddress`, `getAccessAddress` and `getStreet` resolve with the item itself. An id that isn't a UUID does the same without a request, instead of rejecting with KDS' 400. A list that finds nothing is still `[]`. Ids are still strings, and one in upper case now finds its address.
- **`MunicipalityCode`** is one of the 99 four-digit codes KDS answers with. `municipalityCodes` and `municipality-codes` take only those (`"0101"`, not `"101"` or `101`), `Place.municipalityCode` is one, and `isMunicipalityCode()` checks a string from elsewhere.
- **New names**: `AdressevaelgerClient` is `AddressClient`, and `AdressevaelgerError` is `AddressClientError`.
- **DAR's own fields are only in `raw`**: `statusCode`, `validFrom`, `validTo`, `registeredFrom` and `registeredTo` are gone from `Address` and `AccessAddress`.
- **`@dk-address/react` and `@dk-address/web` export what they use**: `createClient`, `AddressClientError`, `isMunicipalityCode` and every client and core type their API refers to. `@dk-address/client` no longer exports its request helpers (`sanitizeQuery`, `normalizeMunicipalityCode`, `isAbortError`, the `normalize…` functions, `MAX_LIMIT`, `MAX_QUERY_LENGTH`, `DEFAULT_TOKEN` and `DEFAULT_BASE_URL`), and `@dk-address/core` no longer exports its house number matching and text slots.
- **`<dk-address>` types its events on the element**, in `DkAddressElementEventMap`. Only `addressselect` and `addressidchange`, which bubble, are added to every element's events; `statechange` is typed on the field alone.
