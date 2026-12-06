import { AddressInput, type Address } from "@dk-address/react";
import { useState } from "react";

function summary(address: Address) {
  return {
    id: address.id,
    label: address.label,
    floor: address.floor,
    door: address.door,
    postalCode: address.postal.code,
    municipalityCode: address.municipalityCode,
    position: address.position,
  };
}

export function QuickstartDemo() {
  const [address, setAddress] = useState<Address | null>(null);

  return (
    <div className="not-prose flex flex-col gap-3">
      <AddressInput onSelect={(selection) => setAddress(selection.details)}>
        <div className="flex flex-col gap-1">
          <AddressInput.Label className="text-sm font-medium">Adresse</AddressInput.Label>
          <AddressInput.Input
            placeholder="Prøv Vesterbrog"
            className="rounded-md border bg-transparent px-2 py-1.5 outline-none focus:ring-2 focus:ring-fd-primary/40"
          />
        </div>
        <AddressInput.Popup
          sideOffset={4}
          className="max-h-(--available-height) w-(--anchor-width) overflow-auto rounded-md border bg-fd-popover shadow-lg"
        >
          <AddressInput.List>
            {(suggestion) => (
              <AddressInput.Item
                suggestion={suggestion}
                className="px-3 py-1.5 text-sm data-[highlighted]:bg-fd-accent"
              />
            )}
          </AddressInput.List>
        </AddressInput.Popup>
      </AddressInput>
      {address && (
        <pre className="overflow-auto rounded-lg border bg-fd-muted p-3 text-xs">
          {JSON.stringify(summary(address), null, 2)}
        </pre>
      )}
    </div>
  );
}
