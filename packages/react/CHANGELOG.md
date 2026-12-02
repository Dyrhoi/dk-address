# @dk-address/react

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
