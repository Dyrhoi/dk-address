// shadcn/ui block for @dk-address/react. Copy into components/ui/address-input.tsx.
// Needs: @dk-address/react, lucide-react, and the cn() helper every shadcn/ui project has.
"use client";

import {
  AddressInput as AddressInputPrimitive,
  useAddressInput,
  type AddressInputClearProps,
  type AddressInputControlProps,
  type AddressInputEmptyProps,
  type AddressInputInputProps,
  type AddressInputItemProps,
  type AddressInputLabelProps,
  type AddressInputListProps,
  type AddressInputPopupProps,
  type AddressInputProps,
  type AddressInputStatusProps,
  type AddressFields,
  type SearchKind,
  type Suggestion,
} from "@dk-address/react";
import { Building2Icon, HouseIcon, MapPinIcon, SignpostIcon, XIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

// Parts take a className string or a function of their state; merge ours with yours.
type ClassName<State> = string | ((state: State) => string | undefined) | undefined;

function withClassName<State>(base: string, className: ClassName<State>): ClassName<State> {
  return typeof className === "function"
    ? (state: State) => cn(base, className(state))
    : cn(base, className);
}

function AddressInput<
  Kind extends SearchKind = "address",
  Fields extends AddressFields = AddressFields,
>(props: AddressInputProps<Kind, Fields>) {
  return <AddressInputPrimitive {...props} />;
}

function AddressInputLabel({ className, ...props }: AddressInputLabelProps) {
  return (
    <AddressInputPrimitive.Label
      className={withClassName(
        "flex items-center gap-2 text-sm leading-none font-medium select-none",
        className,
      )}
      {...props}
    />
  );
}

function AddressInputControl({ className, ...props }: AddressInputControlProps) {
  return (
    <AddressInputPrimitive.Control
      data-slot="address-input-control"
      className={cn(
        "border-input dark:bg-input/30 flex h-9 w-full min-w-0 items-center gap-2 rounded-md border bg-transparent px-3 shadow-xs transition-[color,box-shadow]",
        "focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]",
        "has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20 dark:has-[[aria-invalid=true]]:ring-destructive/40",
        "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

function AddressInputInput({ className, ...props }: AddressInputInputProps) {
  return (
    <AddressInputPrimitive.Input
      className={withClassName(
        "placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground h-full w-full min-w-0 flex-1 bg-transparent py-1 text-base outline-none disabled:cursor-not-allowed md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

function AddressInputClear({ className, children, ...props }: AddressInputClearProps) {
  return (
    <AddressInputPrimitive.Clear
      aria-label="Ryd"
      className={withClassName(
        "text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 rounded-xs outline-none focus-visible:ring-[3px]",
        className,
      )}
      {...props}
    >
      {children ?? <XIcon />}
    </AddressInputPrimitive.Clear>
  );
}

function AddressInputContent({ className, sideOffset = 4, ...props }: AddressInputPopupProps) {
  return (
    <AddressInputPrimitive.Popup
      sideOffset={sideOffset}
      className={withClassName(
        "bg-popover text-popover-foreground z-50 max-h-[min(var(--available-height),20rem)] w-(--anchor-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-md border p-1 shadow-md transition-[opacity,scale] duration-100 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

function AddressInputList({ children, ...props }: AddressInputListProps) {
  return (
    <AddressInputPrimitive.List {...props}>
      {children ?? ((suggestion) => <AddressInputItem suggestion={suggestion} />)}
    </AddressInputPrimitive.List>
  );
}

const suggestionIcons: Record<Suggestion["type"], ReactNode> = {
  streetName: <SignpostIcon />,
  streetNameNumber: <SignpostIcon />,
  street: <MapPinIcon />,
  accessAddress: <Building2Icon />,
  address: <HouseIcon />,
};

function AddressInputItem({ className, suggestion, children, ...props }: AddressInputItemProps) {
  return (
    <AddressInputPrimitive.Item
      suggestion={suggestion}
      className={withClassName(
        "relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children ?? (
        <>
          {suggestionIcons[suggestion.type]}
          <span className="truncate">{suggestion.label}</span>
        </>
      )}
    </AddressInputPrimitive.Item>
  );
}

function AddressInputEmpty({ className, children, ...props }: AddressInputEmptyProps) {
  return (
    <AddressInputPrimitive.Empty
      className={withClassName(
        "text-muted-foreground py-6 text-center text-sm empty:hidden",
        className,
      )}
      {...props}
    >
      {children ?? ((state) => (state.empty && !state.loading ? "Ingen adresser fundet." : null))}
    </AddressInputPrimitive.Empty>
  );
}

function AddressInputStatus({ className, children, ...props }: AddressInputStatusProps) {
  return (
    <AddressInputPrimitive.Status className={withClassName("sr-only", className)} {...props}>
      {children ?? ((state) => (state.loading ? "Søger…" : `${state.count} adresser`))}
    </AddressInputPrimitive.Status>
  );
}

/** Tells people what to type into the gap the caret was moved to after a pick. */
function AddressInputHint({
  className,
  houseNumber = "Skriv husnummeret.",
  unit = "Skriv etage og dør, eller vælg en.",
  ...props
}: Omit<ComponentProps<"p">, "children"> & { houseNumber?: ReactNode; unit?: ReactNode }) {
  const { state } = useAddressInput();
  const hint =
    state.slot && !state.slot.text
      ? state.slot.kind === "houseNumber"
        ? houseNumber
        : unit
      : null;
  return (
    <p
      data-slot="address-input-hint"
      aria-live="polite"
      className={cn("text-muted-foreground min-h-5 text-sm", className)}
      {...props}
    >
      {hint}
    </p>
  );
}

export {
  AddressInput,
  AddressInputClear,
  AddressInputContent,
  AddressInputControl,
  AddressInputEmpty,
  AddressInputHint,
  AddressInputInput,
  AddressInputItem,
  AddressInputLabel,
  AddressInputList,
  AddressInputStatus,
};
