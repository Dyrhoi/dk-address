import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteLabel,
  AutocompleteList,
  AutocompleteStatus,
} from "@ui-sdk/react/autocomplete";
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { suggestionKey } from "../client/normalize.ts";
import type { Suggestion } from "../client/types.ts";
import type { AutosuggestOptions, AutosuggestState } from "../core/store.ts";
import { useAutosuggestStore, useCaretPlacement } from "../react/use-autosuggest-store.ts";

export interface AddressAutocompleteProps extends AutosuggestOptions {
  label: ReactNode;
  placeholder?: string;
  /** The name the text submits under in a form. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  /** Highlight the first suggestion while typing, so Enter picks it. */
  autoHighlight?: boolean;
  /** Content of each suggestion. Defaults to its label. */
  renderItem?: (suggestion: Suggestion) => ReactNode;
  /** Shown while a search is running. */
  loadingText?: ReactNode;
  /** Shown when a search finds nothing. */
  emptyText?: ReactNode;
  /** Called on every state change, e.g. to show the selection next to the field. */
  onStateChange?: (state: AutosuggestState) => void;
}

/**
 * An unstyled ui-sdk Autocomplete wired to KDS Adressevælger. Picking a street or a house
 * number refines the text and leaves the caret in the gap; picking a final address
 * closes the list and loads its details.
 */
export function AddressAutocomplete({
  label,
  placeholder,
  name,
  required,
  disabled,
  autoHighlight,
  renderItem,
  loadingText = "Searching…",
  emptyText = "No addresses found.",
  onStateChange,
  ...options
}: AddressAutocompleteProps) {
  const { store, state } = useAutosuggestStore(options);
  const inputRef = useRef<HTMLInputElement | null>(null);
  useCaretPlacement(inputRef, state.caret, state.value);

  const onStateChangeRef = useRef(onStateChange);
  useLayoutEffect(() => {
    onStateChangeRef.current = onStateChange;
  });
  useEffect(() => {
    onStateChangeRef.current?.(state);
  }, [state]);

  const byKey = useMemo(
    () => new Map(state.suggestions.map((suggestion) => [suggestionKey(suggestion), suggestion])),
    [state.suggestions],
  );

  return (
    <Autocomplete
      value={state.value}
      open={state.open && state.status !== "idle"}
      filter={false}
      status={state.status === "success" ? "idle" : state.status}
      autoHighlight={autoHighlight}
      name={name}
      required={required}
      disabled={disabled}
      onValueChange={(next, details) => {
        if (details.reason === "item-press" && details.item) {
          // The store decides the text and caret after a pick, not ui-sdk.
          details.cancel();
          const suggestion = byKey.get(details.item.value);
          if (suggestion) void store.select(suggestion);
          return;
        }
        if (details.reason === "clear-press") {
          store.clear();
          return;
        }
        store.setInput(next);
      }}
      onOpenChange={(next, details) => {
        // After a pick the store keeps the list open to refine, or closes it when done.
        if (details.reason === "item-press") return;
        store.setOpen(next);
      }}
    >
      <AutocompleteLabel>{label}</AutocompleteLabel>
      <AutocompleteInput ref={inputRef} placeholder={placeholder} />
      <AutocompleteContent>
        <AutocompleteStatus>{(status) => (status.loading ? loadingText : null)}</AutocompleteStatus>
        <AutocompleteEmpty>
          {(empty) => (empty.empty && !empty.loading ? emptyText : null)}
        </AutocompleteEmpty>
        <AutocompleteList>
          {state.suggestions.map((suggestion) => {
            const key = suggestionKey(suggestion);
            return (
              <AutocompleteItem key={key} value={key} label={suggestion.label}>
                {renderItem ? renderItem(suggestion) : suggestion.label}
              </AutocompleteItem>
            );
          })}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  );
}
