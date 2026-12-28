# @dk-address/web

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

- [#22](https://github.com/Dyrhoi/dk-address/pull/22) [`dfe6d51`](https://github.com/Dyrhoi/dk-address/commit/dfe6d51ccb68b3627bf81143a4c3bcc2c32f3f9b) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - New package: `@dk-address/web`, the address field as unstyled custom elements for plain HTML, Vue, Svelte or Angular. Build it from `<dk-address>` and its parts, like `AddressInput`. `id-name` submits the picked address's id from a hidden input, `default-address-id` fills the field from a saved id and again on a form reset, and `addressselect` fires with the whole address. For form libraries, the `addressId` property (or the `address-id` attribute) reads and sets the picked id, and `addressidchange` fires when it changes. `dist/dk-address.js` is a self-contained bundle for loading it from a CDN with one `<script type="module">` tag.
- Updated dependencies []:
  - @dk-address/client@0.1.3
  - @dk-address/core@0.1.3
