import { suggestionKey, useAddressAutosuggest, type SearchKind } from "@repo/adressevaelger/react";
import { useState } from "react";
import { KindToggle, StateInspector } from "./state-inspector";

export function ReactDemo() {
  const [kind, setKind] = useState<SearchKind>("address");
  const { getLabelProps, getInputProps, getListboxProps, getOptionProps, isOpen, state } =
    useAddressAutosuggest({ kind });

  return (
    <div className="not-prose flex flex-col gap-4">
      <KindToggle value={kind} onChange={setKind} />
      <div className="flex flex-col gap-1">
        {/* getLabelProps adds htmlFor, which the linter cannot see through the spread. */}
        {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
        <label {...getLabelProps()}>Address</label>
        <input
          {...getInputProps({ placeholder: "Try Vesterbrog", className: "border px-2 py-1" })}
        />
        {isOpen && (
          <ul {...getListboxProps({ className: "max-h-72 overflow-auto border" })}>
            {state.suggestions.map((suggestion, index) => (
              <li
                key={suggestionKey(suggestion)}
                {...getOptionProps({
                  index,
                  className: "px-2 py-1 data-[highlighted]:bg-fd-accent",
                })}
              >
                {suggestion.label} <small>({suggestion.type})</small>
              </li>
            ))}
          </ul>
        )}
      </div>
      <StateInspector state={state} />
    </div>
  );
}
