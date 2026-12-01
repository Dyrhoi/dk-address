import { AddressInput, type Selection } from "@dk-address/react";
import { useState } from "react";

function summary(details: NonNullable<Selection["details"]>) {
  const accessAddress = details.type === "address" ? details.accessAddress : details;
  return {
    id: details.id,
    label: details.label,
    floor: details.type === "address" ? details.floor : undefined,
    door: details.type === "address" ? details.door : undefined,
    postalCode: accessAddress.postalCode.code,
    municipalityCode: accessAddress.municipalityCode,
    position: accessAddress.position,
  };
}

export function QuickstartDemo() {
  const [selection, setSelection] = useState<Selection | null>(null);

  return (
    <div className="not-prose flex flex-col gap-3">
      <AddressInput onSelect={setSelection}>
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
      {selection?.details && (
        <pre className="overflow-auto rounded-lg border bg-fd-muted p-3 text-xs">
          {JSON.stringify(summary(selection.details), null, 2)}
        </pre>
      )}
    </div>
  );
}
