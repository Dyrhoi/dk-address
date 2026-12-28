# @dk-address/core

## 0.2.1

### Patch Changes

- Updated dependencies []:
  - @dk-address/client@0.2.1

## 0.2.0

### Patch Changes

- [#33](https://github.com/Dyrhoi/dk-address/pull/33) [`37ff2e1`](https://github.com/Dyrhoi/dk-address/commit/37ff2e161ccb54a84dfae9b15d27801fa239482e) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - Match house numbers by prefix again when the house number of a picked address is edited. Changing `28` to `2` in `Vesterbrogade 28, st. 1, 1620 København V` used to find nothing, since KDS only matches whole house numbers; now the field lists the street's house numbers from `2A`, as it does after a street is picked. The same goes for an address filled in with `selectById()`, and for the search field after a pick splits the address into `fields`. `state.slot` describes the house number while it's edited. Also update ui-sdk, which `@dk-address/react` and `@dk-address/web` are built on, to 0.1.0-beta.24.

- [#30](https://github.com/Dyrhoi/dk-address/pull/30) [`286fea1`](https://github.com/Dyrhoi/dk-address/commit/286fea13576f4d08e13bdb0f86eab198bfe90403) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - Fix the field getting stuck when a search or lookup is cut short:

  - Picking an address while a search is still out no longer leaves `status` at `"loading"`, so `data-loading` and the status text clear.
  - `selectById()` closes the list and ends any search, even when it fails, and replaces a pick whose address is still loading instead of leaving it at `"loading"`.
  - With `fields`, a `selectById()` that fails or finds no address shows the fields, like a failed pick, so the address can be typed by hand.
  - `destroy()` settles the search or pick it cancels, since the store can be used again afterwards, as `AddressInput` does inside React's `<Activity>`.
  - After a pick, long text in the search field no longer cuts off the postal code it searches in.

- Updated dependencies [[`291de1e`](https://github.com/Dyrhoi/dk-address/commit/291de1ee4be204836c94e48f08374330ca2b5684), [`291de1e`](https://github.com/Dyrhoi/dk-address/commit/291de1ee4be204836c94e48f08374330ca2b5684)]:
  - @dk-address/client@0.2.0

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
