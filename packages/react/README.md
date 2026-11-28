# @dk-address/react

Unstyled React address autocomplete for Danish addresses, built on [KDS Adressevælger](https://confluence.kds.dk/spaces/ADV/pages/234782998), the replacement for DAWA's autocomplete. It needs React 19 or newer, and no API key.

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

Read the [quickstart](https://dk-address.dyrhoi.com/docs/quickstart) and the [AddressInput reference](https://dk-address.dyrhoi.com/docs/reference/address-input) to style it, wire it into forms or use it from another component library.
