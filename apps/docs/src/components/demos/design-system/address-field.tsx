import {
  AddressInput,
  useAddressInput,
  type AddressInputProps,
  type Suggestion,
} from "@repo/adressevaelger/react";
import { Building2, House, MapPin, Signpost, X } from "lucide-react";
import { useEffect, useId, type ReactNode } from "react";

export interface AddressFieldProps extends Omit<AddressInputProps, "children"> {
  label: string;
  description?: string;
  error?: string;
  placeholder?: string;
  /** Also submit the selected address id under this name. */
  idName?: string;
  /** Prefill from a stored address id, e.g. in an edit form. */
  defaultAddressId?: string;
}

const icons: Record<Suggestion["type"], ReactNode> = {
  streetName: <Signpost className="size-4" />,
  streetNameNumber: <Signpost className="size-4" />,
  street: <MapPin className="size-4" />,
  accessAddress: <Building2 className="size-4" />,
  address: <House className="size-4" />,
};

function hint(suggestion: Suggestion): string | null {
  switch (suggestion.type) {
    case "streetName":
      return "Road";
    case "streetNameNumber":
      return "Road and number";
    case "street":
      return `${suggestion.accessAddressCount} numbers`;
    case "accessAddress":
      return "Building";
    case "address":
      return null;
  }
}

export function AddressField({
  label,
  description,
  error,
  placeholder,
  idName,
  defaultAddressId,
  ...props
}: AddressFieldProps) {
  const descriptionId = useId();
  const errorId = useId();
  const describedBy = [description && descriptionId, error && errorId].filter(Boolean).join(" ");

  return (
    <AddressInput {...props}>
      <div className="flex flex-col gap-1.5">
        <AddressInput.Label className="text-sm font-medium">{label}</AddressInput.Label>
        <AddressInput.Control
          className={`flex items-center gap-2 rounded-lg border bg-fd-background px-2.5 transition-shadow data-[open]:ring-2 data-[open]:ring-fd-primary/30 ${
            error ? "border-red-500" : "border-fd-border"
          }`}
        >
          <MapPin aria-hidden className="size-4 shrink-0 text-fd-muted-foreground" />
          <AddressInput.Input
            placeholder={placeholder}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy || undefined}
            className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-fd-muted-foreground"
          />
          <AddressInput.Clear
            aria-label={`Clear ${label.toLowerCase()}`}
            className="rounded p-0.5 text-fd-muted-foreground hover:text-fd-foreground"
          >
            <X aria-hidden className="size-4" />
          </AddressInput.Clear>
        </AddressInput.Control>
        <GapHint />
        {description && (
          <p id={descriptionId} className="text-xs text-fd-muted-foreground">
            {description}
          </p>
        )}
        {error && (
          <p id={errorId} className="text-xs text-red-600">
            {error}
          </p>
        )}
      </div>

      <AddressInput.Popup
        sideOffset={6}
        className="z-50 max-h-[min(20rem,var(--available-height))] w-(--anchor-width) overflow-auto rounded-lg border bg-fd-popover p-1 shadow-lg"
      >
        <AddressInput.Status className="sr-only">
          {(status) => (status.loading ? "Searching…" : `${status.count} suggestions`)}
        </AddressInput.Status>
        <AddressInput.Empty className="px-2 py-1.5 text-sm text-fd-muted-foreground">
          {(empty) => (empty.empty && !empty.loading ? "No addresses found." : null)}
        </AddressInput.Empty>
        <AddressInput.List>
          {(suggestion) => (
            <AddressInput.Item
              suggestion={suggestion}
              className={(state) =>
                `flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${
                  state.highlighted ? "bg-fd-accent text-fd-accent-foreground" : ""
                }`
              }
            >
              <span aria-hidden className="shrink-0 text-fd-muted-foreground">
                {icons[suggestion.type]}
              </span>
              <span className="flex-1">{suggestion.label}</span>
              <span className="text-xs text-fd-muted-foreground">{hint(suggestion)}</span>
            </AddressInput.Item>
          )}
        </AddressInput.List>
      </AddressInput.Popup>

      {idName && <SelectedId name={idName} />}
      {defaultAddressId && <Prefill id={defaultAddressId} />}
    </AddressInput>
  );
}

/** Tells people what goes in the gap the caret was moved to. */
function GapHint() {
  const { state } = useAddressInput();
  const text =
    state.slot && !state.slot.text
      ? state.slot.kind === "houseNumber"
        ? "Now type the house number."
        : "Now type floor and door, or pick one below."
      : "";
  return (
    <p aria-live="polite" className="min-h-4 text-xs text-fd-muted-foreground">
      {text}
    </p>
  );
}

/** Submits the selected address id next to the text. Empty until an address is picked. */
function SelectedId({ name }: { name: string }) {
  const { state } = useAddressInput();
  const id = state.selection?.status === "success" ? (state.selection.details?.id ?? "") : "";
  return <input type="hidden" name={name} value={id} />;
}

function Prefill({ id }: { id: string }) {
  const { selectById } = useAddressInput();
  useEffect(() => {
    void selectById(id);
  }, [id, selectById]);
  return null;
}
