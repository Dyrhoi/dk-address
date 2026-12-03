# @dk-address/core

## 0.1.4

### Patch Changes

- Updated dependencies []:
  - @dk-address/client@0.1.4

## 0.1.3

### Patch Changes

- Updated dependencies []:
  - @dk-address/client@0.1.3

## 0.1.2

### Patch Changes

- [#14](https://github.com/Dyrhoi/dk-address/pull/14) [`26be097`](https://github.com/Dyrhoi/dk-address/commit/26be0975e0ef2b13761d4f12d54f31c5fba92dfc) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - Add `addressFields()`, which splits a picked address into the fields your form has. Each field holds an unbroken stretch of street, house number, floor, door, supplementary town name, postal code and city, and TypeScript rejects a definition that breaks that order.

  Pass a definition to `createAddressAutosuggest` as `fields` and the store fills them after a pick, shows them when search or the details lookup fails, and clears `selection` once a field is edited. With `searchField`, the input turns into the field holding the street. Without `fields`, the store works as before.

- Updated dependencies []:
  - @dk-address/client@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies []:
  - @dk-address/client@0.1.1

## 0.1.0

### Minor Changes

- [#6](https://github.com/Dyrhoi/dk-address/pull/6) [`75316df`](https://github.com/Dyrhoi/dk-address/commit/75316dfdd0dfe72d81fbfd322468e742771546ef) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - First release on npm.

### Patch Changes

- Updated dependencies [[`75316df`](https://github.com/Dyrhoi/dk-address/commit/75316dfdd0dfe72d81fbfd322468e742771546ef)]:
  - @dk-address/client@0.1.0
