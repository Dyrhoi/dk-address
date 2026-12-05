import { AddressInput, type AddressInputProps } from "@dk-address/react";

export function DemoField({ children, ...props }: AddressInputProps) {
  return (
    <AddressInput {...props}>
      <div className="not-prose flex flex-col gap-1">
        <AddressInput.Label className="text-sm font-medium">Adresse</AddressInput.Label>
        <AddressInput.Control className="flex items-center rounded-md border px-2 data-[open]:ring-2 data-[open]:ring-fd-primary/40">
          <AddressInput.Input
            placeholder="Prøv Vesterbrog"
            className="min-w-0 flex-1 bg-transparent py-1.5 outline-none"
          />
          <AddressInput.Clear aria-label="Ryd" className="px-1 text-fd-muted-foreground">
            ×
          </AddressInput.Clear>
        </AddressInput.Control>
      </div>
      <AddressInput.Popup
        sideOffset={4}
        className="max-h-(--available-height) w-(--anchor-width) overflow-auto rounded-md border bg-fd-popover shadow-lg"
      >
        <AddressInput.Status className="sr-only">
          {(status) => (status.loading ? "Søger…" : `${status.count} forslag`)}
        </AddressInput.Status>
        <AddressInput.Empty className="px-3 py-2 text-sm text-fd-muted-foreground empty:hidden">
          {(empty) => (empty.empty && !empty.loading ? "Ingen adresser fundet." : null)}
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
      {children}
    </AddressInput>
  );
}
