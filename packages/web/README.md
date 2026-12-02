# @dk-address/web

Danish address autocomplete as unstyled web components, built on [KDS Adressevælger](https://confluence.kds.dk/spaces/ADV/pages/234782998), the replacement for DAWA's autocomplete. It works in plain HTML and in any framework, and needs no API key.

Load it from a CDN:

```html
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@dk-address/web@0.1/dist/dk-address.js"
></script>
```

Or install it, and import it once in your app:

```sh
npm i @dk-address/web
```

```js
import "@dk-address/web";
```

Then build the field from its parts:

```html
<dk-address name="address" id-name="address_id">
  <dk-address-label>Address</dk-address-label>
  <dk-address-input><input /></dk-address-input>
  <dk-address-popup hidden>
    <dk-address-list></dk-address-list>
  </dk-address-popup>
</dk-address>

<script type="module">
  document.querySelector("dk-address").addEventListener("addressselect", (event) => {
    console.log(event.detail.details);
  });
</script>
```

In a form, the text submits under `name` and the picked address's id under `id-name`. Copy a styled field from the [plain HTML block](https://dk-address.dyrhoi.com/docs/blocks/html), and read [Use it without React](https://dk-address.dyrhoi.com/docs/guides/vanilla) to prefill it from a saved id and read its state.
