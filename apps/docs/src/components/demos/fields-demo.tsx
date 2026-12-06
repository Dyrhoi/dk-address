import { createClient, type AddressClient } from "@dk-address/client";
import {
  AddressInput,
  addressFields,
  addressInputOptions,
  useAddressFields,
  useAddressInput,
} from "@dk-address/react";
import { useId, useState } from "react";

const delivery = addressInputOptions({
  fields: addressFields()
    .field("street", "street houseNumber")
    .field("floor", "floor")
    .field("door", "door")
    .field("postalCode", "postalCode")
    .field("city", "city"),
  searchField: "street",
});

type Connection = "online" | "offline" | "lookup";

const offline = (): Promise<Response> => Promise.reject(new TypeError("Failed to fetch"));

// Searches reach KDS; looking up the picked address fails.
const lookupFails = (input: RequestInfo | URL, init?: RequestInit) => {
  const url = input instanceof Request ? input.url : String(input);
  return url.includes("/soeg") ? fetch(input, init) : offline();
};

// Cast because some runtimes' fetch types carry extras, like Bun's `preconnect`.
const clients: Record<Connection, AddressClient> = {
  online: createClient(),
  offline: createClient({ fetch: offline as unknown as typeof fetch }),
  lookup: createClient({ fetch: lookupFails as unknown as typeof fetch }),
};

const connections: { value: Connection; label: string }[] = [
  { value: "online", label: "KDS responds" },
  { value: "offline", label: "No connection" },
  { value: "lookup", label: "Lookup fails" },
];

const inputClass =
  "min-w-0 rounded-md border bg-transparent px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-fd-primary/40";

function ConnectionToggle({
  value,
  onChange,
}: {
  value: Connection;
  onChange: (connection: Connection) => void;
}) {
  return (
    <fieldset className="flex flex-wrap gap-4 text-sm">
      <legend className="sr-only">Connection to KDS</legend>
      {connections.map((connection) => (
        <label key={connection.value} className="flex items-center gap-1.5">
          <input
            type="radio"
            name="connection"
            checked={value === connection.value}
            onChange={() => onChange(connection.value)}
          />
          {connection.label}
        </label>
      ))}
    </fieldset>
  );
}

function FailureNote() {
  const { state } = useAddressInput();
  const selection = state.selection?.status;
  const failed = state.status === "error" || selection === "error" || selection === "not-found";
  return (
    <p aria-live="polite" className="text-sm text-fd-muted-foreground empty:hidden">
      {failed ? "Adressen kunne ikke hentes. Skriv den i felterne." : null}
    </p>
  );
}

const parts = [
  ["floor", "Etage"],
  ["door", "Dør"],
  ["postalCode", "Postnr."],
  ["city", "By"],
] as const;

function DeliveryFields() {
  const id = useId();
  const { expanded, field, expand } = useAddressFields(delivery);
  if (!expanded) {
    return (
      <button
        type="button"
        onClick={expand}
        className="self-start text-sm text-fd-muted-foreground underline underline-offset-4 hover:text-fd-foreground"
      >
        Kan du ikke finde adressen? Skriv den selv
      </button>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 @lg:grid-cols-[1fr_1fr_1fr_2fr]">
      {parts.map(([name, label]) => (
        <div key={name} className="flex min-w-0 flex-col gap-1">
          <label htmlFor={`${id}-${name}`} className="text-sm font-medium">
            {label}
          </label>
          <input id={`${id}-${name}`} className={inputClass} {...field(name)} />
        </div>
      ))}
    </div>
  );
}

function Values() {
  const { state } = useAddressInput();
  const addressId = state.selection?.status === "success" ? state.selection.details.id : null;
  return (
    <pre className="overflow-auto rounded-lg border bg-fd-muted p-3 text-xs">
      {JSON.stringify({ ...state.fields, addressId }, null, 2)}
    </pre>
  );
}

export function FieldsDemo() {
  const [connection, setConnection] = useState<Connection>("online");

  return (
    <div className="not-prose @container flex flex-col gap-4">
      <ConnectionToggle value={connection} onChange={setConnection} />
      <AddressInput key={connection} client={clients[connection]} {...delivery}>
        <div className="flex flex-col gap-1">
          <AddressInput.Label className="text-sm font-medium">Vej og husnummer</AddressInput.Label>
          <AddressInput.Control className="flex items-center rounded-md border px-2 data-[open]:ring-2 data-[open]:ring-fd-primary/40">
            <AddressInput.Input
              placeholder="Prøv Vesterbrogade 28"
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
          <AddressInput.List>
            {(suggestion) => (
              <AddressInput.Item
                suggestion={suggestion}
                className="px-3 py-1.5 text-sm data-[highlighted]:bg-fd-accent"
              />
            )}
          </AddressInput.List>
        </AddressInput.Popup>
        <FailureNote />
        <DeliveryFields />
        <Values />
      </AddressInput>
    </div>
  );
}
