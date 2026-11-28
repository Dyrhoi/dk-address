"use client";

import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type RefObject } from "react";
import {
  createAddressAutosuggest,
  type AddressAutosuggest,
  type AutosuggestOptions,
  type AutosuggestState,
  type Caret,
} from "@dk-address/core";

/** Create one store for the component's lifetime, keep its options in sync and subscribe to it. */
export function useAutosuggestStore(options: AutosuggestOptions): {
  store: AddressAutosuggest;
  state: AutosuggestState;
} {
  const {
    onSelect,
    client,
    kind,
    debounceMs,
    limit,
    municipalityCodes,
    includeProvisional,
    houseNumberPrefix,
    fetchDetails,
  } = options;

  const [store] = useState(() => createAddressAutosuggest(options));

  useLayoutEffect(() => {
    store.setOptions({ onSelect });
  }, [store, onSelect]);

  const municipalityKey = municipalityCodes?.join(",") ?? "";
  useEffect(() => {
    store.setOptions({
      client,
      kind,
      debounceMs,
      limit,
      municipalityCodes: municipalityKey ? municipalityKey.split(",") : undefined,
      includeProvisional,
      houseNumberPrefix,
      fetchDetails,
    });
  }, [
    store,
    client,
    kind,
    debounceMs,
    limit,
    municipalityKey,
    includeProvisional,
    houseNumberPrefix,
    fetchDetails,
  ]);

  useEffect(() => () => store.destroy(), [store]);

  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  return { store, state };
}

/**
 * Move the caret where the store asks after a pick. Only in a focused input, so prefilling
 * with `selectById` never steals focus.
 */
export function useCaretPlacement(
  inputRef: RefObject<HTMLInputElement | null>,
  caret: Caret | null,
  value: string,
): void {
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || !caret) return;
    const place = () => {
      if (input.ownerDocument.activeElement !== input || input.value !== value) return;
      input.setSelectionRange(caret.position, caret.position);
    };
    place();
    // Input wrappers that write the DOM value in a later effect move the caret to the end again.
    const frame = requestAnimationFrame(place);
    return () => cancelAnimationFrame(frame);
  }, [inputRef, caret, value]);
}
