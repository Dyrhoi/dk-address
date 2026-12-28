# @dk-address/react

## 0.2.1

### Patch Changes

- [#39](https://github.com/Dyrhoi/dk-address/pull/39) [`767025d`](https://github.com/Dyrhoi/dk-address/commit/767025dd0f3b1711cbf30ed9d22ca2fc717ac033) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - Update ui-sdk to 0.1.0-beta.26. A tap on a suggestion now picks it in in-app browsers that blur the field before the tap's click, like some iOS webviews. Android's back gesture closes an open list instead of leaving the page, and the highlighted suggestion scrolls into view after a new search.
- Updated dependencies []:
  - @dk-address/client@0.2.1
  - @dk-address/core@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies [[`37ff2e1`](https://github.com/Dyrhoi/dk-address/commit/37ff2e161ccb54a84dfae9b15d27801fa239482e), [`286fea1`](https://github.com/Dyrhoi/dk-address/commit/286fea13576f4d08e13bdb0f86eab198bfe90403), [`291de1e`](https://github.com/Dyrhoi/dk-address/commit/291de1ee4be204836c94e48f08374330ca2b5684), [`291de1e`](https://github.com/Dyrhoi/dk-address/commit/291de1ee4be204836c94e48f08374330ca2b5684)]:
  - @dk-address/core@0.2.0
  - @dk-address/client@0.2.0

## 0.1.4

### Patch Changes

- [#26](https://github.com/Dyrhoi/dk-address/pull/26) [`3a5b936`](https://github.com/Dyrhoi/dk-address/commit/3a5b9362b7dc839a53c7062596cd40820fab7f8b) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - `AddressInput` gets the address id API of `<dk-address>`. `defaultAddressId` fills the field from a saved id on mount and again when its form resets, `idName` submits the picked address's id from a hidden input, and `addressId` with `onAddressIdChange(id, selection)` binds the id to a form library. `useAddressAutosuggest` takes `addressId`, `defaultAddressId` and `onAddressIdChange` too.

  `<dk-address>` no longer empties the text being typed when a framework writes back the `""` that `addressidchange` just reported. Both now apply an id only when it differs from the last one set or reported.

- Updated dependencies []:
  - @dk-address/client@0.1.4
  - @dk-address/core@0.1.4

## 0.1.3

### Patch Changes

- [#22](https://github.com/Dyrhoi/dk-address/pull/22) [`dfe6d51`](https://github.com/Dyrhoi/dk-address/commit/dfe6d51ccb68b3627bf81143a4c3bcc2c32f3f9b) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - Tapping a suggestion whose label is already the text in the field, like `Vesterbrogade 28, 1620 København V` after typing 28, now picks it. On touch screens nothing is highlighted before a tap, so the pick was lost and the list stayed open.

- [#22](https://github.com/Dyrhoi/dk-address/pull/22) [`dfe6d51`](https://github.com/Dyrhoi/dk-address/commit/dfe6d51ccb68b3627bf81143a4c3bcc2c32f3f9b) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - Update ui-sdk, which `AddressInput` is built on, to 0.1.0-beta.20.
- Updated dependencies []:
  - @dk-address/client@0.1.3
  - @dk-address/core@0.1.3

## 0.1.2

### Patch Changes

- [#14](https://github.com/Dyrhoi/dk-address/pull/14) [`26be097`](https://github.com/Dyrhoi/dk-address/commit/26be0975e0ef2b13761d4f12d54f31c5fba92dfc) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - `AddressInput` and `useAddressAutosuggest` take `fields` and `searchField`, and the new `useAddressFields(fields)` gives your own inputs the props for each field. `useAddressInput()` adds `expand()`, and `addressFields` is exported from `@dk-address/react` too. Without `fields`, nothing changes.
- Updated dependencies [[`26be097`](https://github.com/Dyrhoi/dk-address/commit/26be0975e0ef2b13761d4f12d54f31c5fba92dfc)]:
  - @dk-address/core@0.1.2
  - @dk-address/client@0.1.2

## 0.1.1

### Patch Changes

- [#10](https://github.com/Dyrhoi/dk-address/pull/10) [`eb7acda`](https://github.com/Dyrhoi/dk-address/commit/eb7acdac3e7127a4d14e388ba6312d26683702d3) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - Render `AddressInput` and its parts from a React Server Component, like a page in the Next.js App Router. The modules that use React state now start with `"use client"`, so importing the package from the server no longer fails with `createContext is not a function`, and `<AddressInput.Label>` and the other parts work through the dot there too. Functions such as `onSelect` still can't be passed from a Server Component: put those fields in your own client component.
- Updated dependencies []:
  - @dk-address/client@0.1.1
  - @dk-address/core@0.1.1

## 0.1.0

### Minor Changes

- [#6](https://github.com/Dyrhoi/dk-address/pull/6) [`75316df`](https://github.com/Dyrhoi/dk-address/commit/75316dfdd0dfe72d81fbfd322468e742771546ef) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - First release on npm.

### Patch Changes

- Updated dependencies [[`75316df`](https://github.com/Dyrhoi/dk-address/commit/75316dfdd0dfe72d81fbfd322468e742771546ef)]:
  - @dk-address/client@0.1.0
  - @dk-address/core@0.1.0
