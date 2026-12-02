# dk-address

[![CI](https://github.com/Dyrhoi/dk-address/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Dyrhoi/dk-address/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@dk-address/react)](https://www.npmjs.com/package/@dk-address/react)
[![License: MIT](https://img.shields.io/github/license/Dyrhoi/dk-address)](LICENSE)
[![Docs](https://img.shields.io/badge/docs-dk--address.dyrhoi.com-blue)](https://dk-address.dyrhoi.com/docs)

Danish address autocomplete for React and plain HTML, built on [KDS Adressevælger](https://confluence.kds.dk/spaces/ADV/pages/234782998), the replacement for DAWA's autocomplete. People type a street name, pick a house number, then a floor and door, and your app gets the whole address with its id, postcode, municipality and position. No API key needed.

**[Documentation](https://dk-address.dyrhoi.com/docs)** · [Try it](https://dk-address.dyrhoi.com)

## Getting started

You need React 19 or newer.

```sh
npm i @dk-address/react
```

```tsx
import { AddressInput } from "@dk-address/react";

export function AddressField() {
  return (
    <AddressInput onSelect={(selection) => console.log(selection.details)}>
      <AddressInput.Label>Address</AddressInput.Label>
      <AddressInput.Input />
      <AddressInput.Popup>
        <AddressInput.List />
      </AddressInput.Popup>
    </AddressInput>
  );
}
```

`AddressInput` searches KDS as people type, and calls `onSelect` once they've picked a whole address. To try it, type `Vesterbrog`, pick the first street, then type `28` and pick an apartment.

In the Next.js App Router, start the file with `"use client"`: `onSelect` is a function, and a Server Component can't pass one on.

The field comes unstyled. Give each part a `className` (plain CSS, CSS modules and Tailwind all work), or start from a ready-made integration:

- [shadcn/ui](https://dk-address.dyrhoi.com/docs/blocks/shadcn): a styled field you copy into `components/ui` and own.
- [Ant Design](https://dk-address.dyrhoi.com/docs/blocks/antd): an `AutoComplete` that works as a control in a `Form.Item`, with the address id as its value.
- [MUI, Mantine and others](https://dk-address.dyrhoi.com/docs/guides/component-libraries): drive your component library's own autocomplete with `useAddressAutosuggest()`.

### Without React

`@dk-address/web` is the same field as custom elements, for plain HTML, Vue, Svelte or Angular. Load it with one tag, and build the field from its parts:

```html
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@dk-address/web@0.1/dist/dk-address.js"
></script>

<dk-address name="address" id-name="address_id">
  <dk-address-label>Address</dk-address-label>
  <dk-address-input><input /></dk-address-input>
  <dk-address-popup hidden>
    <dk-address-list></dk-address-list>
  </dk-address-popup>
</dk-address>
```

In a form, the text submits under `name` and the picked address's id under `id-name`. The [plain HTML block](https://dk-address.dyrhoi.com/docs/blocks/html) is a styled field to copy, and [Use it without React](https://dk-address.dyrhoi.com/docs/guides/vanilla) covers prefilling from a saved id, the `addressselect` event and the rest.

The [quickstart](https://dk-address.dyrhoi.com/docs/quickstart) and the [`AddressInput` page](https://dk-address.dyrhoi.com/docs/address-input) cover styling, forms and server rendering.

## Packages

The four packages share one version.

| Package                                                                  | Version                                                                                                     | Use it for                                                                              |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [`@dk-address/react`](https://www.npmjs.com/package/@dk-address/react)   | [![npm](https://img.shields.io/npm/v/@dk-address/react)](https://www.npmjs.com/package/@dk-address/react)   | `<AddressInput>` and `useAddressAutosuggest()`, for React 19+                           |
| [`@dk-address/web`](https://www.npmjs.com/package/@dk-address/web)       | [![npm](https://img.shields.io/npm/v/@dk-address/web)](https://www.npmjs.com/package/@dk-address/web)       | `<dk-address>` custom elements, for plain HTML, Vue, Svelte or Angular, also from a CDN |
| [`@dk-address/core`](https://www.npmjs.com/package/@dk-address/core)     | [![npm](https://img.shields.io/npm/v/@dk-address/core)](https://www.npmjs.com/package/@dk-address/core)     | The field's behaviour without any UI, for drawing the whole field yourself              |
| [`@dk-address/client`](https://www.npmjs.com/package/@dk-address/client) | [![npm](https://img.shields.io/npm/v/@dk-address/client)](https://www.npmjs.com/package/@dk-address/client) | A typed client for KDS's search and lookup endpoints, if you only need the data         |

## Moving from DAWA

DAWA has shut down. [DAWA er lukket: sådan flytter du dit adressefelt til KDS Adressevælger](https://dk-address.dyrhoi.com/blog/skift-fra-dawa), a blog post in Danish, shows how to move a field that used DAWA's autocomplete.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) covers running the repo, the tests and releases.

## License

[MIT](LICENSE)
