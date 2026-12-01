// An example built from the block: the address splits into fields after a pick.
// Needs the block in components/ui/address-input.tsx, and shadcn/ui's Input and Label.
"use client";

import {
  addressFields,
  useAddressFields,
  useAddressInput,
  type AddressInputProps,
} from "@dk-address/react";
import { MapPinIcon } from "lucide-react";
import { useId } from "react";
import {
  AddressInput,
  AddressInputClear,
  AddressInputContent,
  AddressInputControl,
  AddressInputEmpty,
  AddressInputHint,
  AddressInputInput,
  AddressInputLabel,
  AddressInputList,
  AddressInputStatus,
} from "@/components/ui/address-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const delivery = addressFields()
  .field("street", "street houseNumber")
  .field("floor", "floor")
  .field("door", "door")
  .field("postalCode", "postalCode")
  .field("city", "city");

function DeliveryFields() {
  const id = useId();
  const { expanded, field, expand } = useAddressFields(delivery);
  if (!expanded) {
    return (
      <button
        type="button"
        onClick={expand}
        className="text-muted-foreground hover:text-foreground w-fit text-sm underline underline-offset-4"
      >
        Kan du ikke finde adressen? Skriv den selv
      </button>
    );
  }
  return (
    <div className="grid grid-cols-[1fr_1fr] gap-4 sm:grid-cols-[1fr_1fr_1fr_2fr]">
      <div className="grid gap-2">
        <Label htmlFor={`${id}-floor`}>Etage</Label>
        <Input id={`${id}-floor`} {...field("floor")} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-door`}>Dør</Label>
        <Input id={`${id}-door`} {...field("door")} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-postal-code`}>Postnr.</Label>
        <Input id={`${id}-postal-code`} inputMode="numeric" required {...field("postalCode")} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-city`}>By</Label>
        <Input id={`${id}-city`} required {...field("city")} />
      </div>
    </div>
  );
}

/** The picked address's id, while the fields still hold it. */
function AddressId() {
  const { state } = useAddressInput();
  const id = state.selection?.status === "success" ? (state.selection.details?.id ?? "") : "";
  return <input type="hidden" name="addressId" value={id} />;
}

export function DeliveryAddress(
  props: Omit<AddressInputProps<typeof delivery>, "fields" | "searchField" | "children">,
) {
  return (
    <AddressInput fields={delivery} searchField="street" required {...props}>
      <div className="grid gap-2">
        <AddressInputLabel>Vej og husnummer</AddressInputLabel>
        <AddressInputControl>
          <MapPinIcon />
          <AddressInputInput placeholder="Vesterbrogade 28" />
          <AddressInputClear />
        </AddressInputControl>
        <AddressInputHint />
      </div>
      <AddressInputContent>
        <AddressInputStatus />
        <AddressInputEmpty />
        <AddressInputList />
      </AddressInputContent>
      <DeliveryFields />
      <AddressId />
    </AddressInput>
  );
}
