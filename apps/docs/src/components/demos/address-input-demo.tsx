import { AddressInput, useAddressInput, type SearchKind } from "@repo/adressevaelger/react";
import { useState } from "react";
import { KindToggle, StateInspector } from "./state-inspector";

function Inspector() {
  const { state } = useAddressInput();
  return <StateInspector state={state} />;
}

export function AddressInputDemo() {
  const [kind, setKind] = useState<SearchKind>("address");

  return (
    <div className="not-prose flex flex-col gap-4">
      <KindToggle value={kind} onChange={setKind} />
      <AddressInput kind={kind}>
        <div className="flex flex-col gap-1">
          <AddressInput.Label className="text-sm font-medium">Address</AddressInput.Label>
          <AddressInput.Control className="flex items-center rounded-md border px-2 data-[open]:ring-2 data-[open]:ring-fd-primary/40">
            <AddressInput.Input
              placeholder="Try Vesterbrog"
              className="min-w-0 flex-1 bg-transparent py-1.5 outline-none"
            />
            <AddressInput.Clear aria-label="Clear" className="px-1 text-fd-muted-foreground">
              ×
            </AddressInput.Clear>
          </AddressInput.Control>
        </div>
        <AddressInput.Popup
          sideOffset={4}
          className="max-h-(--available-height) w-(--anchor-width) overflow-auto rounded-md border bg-fd-popover shadow-lg"
        >
          <AddressInput.Empty className="px-3 py-2 text-sm text-fd-muted-foreground">
            {(empty) => (empty.empty && !empty.loading ? "No addresses found." : null)}
          </AddressInput.Empty>
          <AddressInput.List>
            {(suggestion) => (
              <AddressInput.Item
                suggestion={suggestion}
                className="flex justify-between gap-3 px-3 py-1.5 text-sm data-[highlighted]:bg-fd-accent"
              >
                {suggestion.label}
                <span className="text-xs text-fd-muted-foreground">{suggestion.type}</span>
              </AddressInput.Item>
            )}
          </AddressInput.List>
        </AddressInput.Popup>
        <Inspector />
      </AddressInput>
    </div>
  );
}
