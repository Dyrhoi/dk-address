---
"@dk-address/web": patch
---

New package: `@dk-address/web`, the address field as unstyled custom elements for plain HTML, Vue, Svelte or Angular. Build it from `<dk-address>` and its parts, like `AddressInput`. `id-name` submits the picked address's id from a hidden input, `default-address-id` fills the field from a saved id and again on a form reset, and `addressselect` fires with the whole address. For form libraries, the `addressId` property (or the `address-id` attribute) reads and sets the picked id, and `addressidchange` fires when it changes. `dist/dk-address.js` is a self-contained bundle for loading it from a CDN with one `<script type="module">` tag.
