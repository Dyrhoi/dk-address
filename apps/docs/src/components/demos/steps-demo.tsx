import { useAddressInput } from "@dk-address/react";
import { DemoField } from "./address-input/demo-field";

/** The text with the slot in brackets, e.g. `Vesterbrogade [], 1620 København V`. */
function withSlot(value: string, slot: { start: number; end: number } | null): string {
  if (!slot) return value;
  return `${value.slice(0, slot.start)}[${value.slice(slot.start, slot.end)}]${value.slice(slot.end)}`;
}

function Steps() {
  const { state } = useAddressInput();
  const rows: [string, string][] = [
    ["value", state.value ? withSlot(state.value, state.slot) : "(empty)"],
    ["slot", state.slot ? state.slot.kind : "null"],
    ["list", state.open ? `open, ${state.suggestions.length} suggestions` : "closed"],
    ["selection", state.selection ? state.selection.status : "null"],
  ];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border bg-fd-muted p-3 font-mono text-xs">
      {rows.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="text-fd-muted-foreground">{name}</dt>
          <dd className="m-0 break-all">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The field next to the state that changes with each pick. */
export function StepsDemo() {
  return (
    <div className="not-prose flex flex-col gap-4">
      <DemoField>
        <Steps />
      </DemoField>
    </div>
  );
}
