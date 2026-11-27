import type { AutosuggestState, SearchKind } from "@repo/adressevaelger/react";

export function KindToggle({
  value,
  onChange,
}: {
  value: SearchKind;
  onChange: (kind: SearchKind) => void;
}) {
  return (
    <fieldset className="flex gap-4 text-sm">
      <legend className="sr-only">Search for</legend>
      {(["address", "accessAddress"] as const).map((kind) => (
        <label key={kind} className="flex items-center gap-1.5">
          <input
            type="radio"
            name="kind"
            checked={value === kind}
            onChange={() => onChange(kind)}
          />
          {kind === "address" ? "Address (adresse)" : "Access address (husnummer)"}
        </label>
      ))}
    </fieldset>
  );
}

function withCaret(value: string, position: number | undefined): string | undefined {
  return position === undefined
    ? undefined
    : `${value.slice(0, position)}|${value.slice(position)}`;
}

/** Shows the store's state, minus the raw KDS payloads. */
export function StateInspector({ state }: { state: AutosuggestState }) {
  const types: Record<string, number> = {};
  for (const suggestion of state.suggestions)
    types[suggestion.type] = (types[suggestion.type] ?? 0) + 1;
  const summary = {
    value: state.value,
    caret: state.caret && { ...state.caret, shown: withCaret(state.value, state.caret.position) },
    slot: state.slot,
    status: state.status,
    error: state.error ? String(state.error) : null,
    open: state.open,
    suggestions: { count: state.suggestions.length, types },
    selection: state.selection,
  };
  return (
    <pre className="max-h-96 overflow-auto rounded-lg border bg-fd-muted p-3 text-xs">
      {JSON.stringify(summary, (key, value: unknown) => (key === "raw" ? undefined : value), 2)}
    </pre>
  );
}
