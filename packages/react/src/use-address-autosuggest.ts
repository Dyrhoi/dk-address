"use client";

import { useRef, type RefObject } from "react";
import type {
  AddressAutosuggest,
  AddressFields,
  AddressFieldValues,
  AutosuggestOptions,
  AutosuggestState,
} from "@dk-address/core";
import { useAutosuggestStore, useCaretPlacement } from "./use-autosuggest-store.ts";

export interface UseAddressAutosuggestResult<Fields extends AddressFields = AddressFields> {
  state: AutosuggestState<AddressFieldValues<Fields>>;
  /** Call `setInput` on typing, `select` on a pick, `setOpen` when your popup opens or closes. */
  store: AddressAutosuggest<Fields>;
  /**
   * Point this at the DOM input your component library renders, so the caret moves into
   * the gap after a pick (e.g. `ref={(antd) => { inputRef.current = antd?.input ?? null }}`).
   */
  inputRef: RefObject<HTMLInputElement | null>;
}

/**
 * The address autosuggest without any UI, for wiring into a component library's own
 * autocomplete (antd, MUI, Mantine…). It adds no ARIA or keyboard handling; your
 * component provides those.
 */
export function useAddressAutosuggest<Fields extends AddressFields = AddressFields>(
  options: AutosuggestOptions<Fields> = {},
): UseAddressAutosuggestResult<Fields> {
  const { store, state } = useAutosuggestStore(options);
  const inputRef = useRef<HTMLInputElement | null>(null);
  useCaretPlacement(inputRef, state.caret, state.value);
  return { state, store, inputRef };
}
