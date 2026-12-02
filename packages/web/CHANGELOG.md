# @dk-address/web

## 0.1.3

### Patch Changes

- [#22](https://github.com/Dyrhoi/dk-address/pull/22) [`dfe6d51`](https://github.com/Dyrhoi/dk-address/commit/dfe6d51ccb68b3627bf81143a4c3bcc2c32f3f9b) Thanks [@Dyrhoi](https://github.com/Dyrhoi)! - New package: `@dk-address/web`, the address field as unstyled custom elements for plain HTML, Vue, Svelte or Angular. Build it from `<dk-address>` and its parts, like `AddressInput`. `id-name` submits the picked address's id from a hidden input, `default-address-id` fills the field from a saved id and again on a form reset, and `addressselect` fires with the whole address. For form libraries, the `addressId` property (or the `address-id` attribute) reads and sets the picked id, and `addressidchange` fires when it changes. `dist/dk-address.js` is a self-contained bundle for loading it from a CDN with one `<script type="module">` tag.
- Updated dependencies []:
  - @dk-address/client@0.1.3
  - @dk-address/core@0.1.3
