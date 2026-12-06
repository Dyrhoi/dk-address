"use client";

import { useRef, type RefObject } from "react";
import type { SearchKind } from "@dk-address/client";
import type {
  AddressAutosuggest,
  AddressFields,
  AddressFieldValues,
  AutosuggestOptions,
  AutosuggestState,
} from "@dk-address/core";
import { useAddressId, type AddressIdControls, type AddressIdOptions } from "./use-address-id.ts";
import { useAutosuggestStore, useCaretPlacement } from "./use-autosuggest-store.ts";

/** The store's options, plus the address id to bind a form library to. */
export type UseAddressAutosuggestOptions<
  Kind extends SearchKind = SearchKind,
  Fields extends AddressFields = AddressFields,
> = AutosuggestOptions<Kind, Fields> & AddressIdOptions<Kind>;

export interface UseAddressAutosuggestResult<
  Kind extends SearchKind = SearchKind,
  Fields extends AddressFields = AddressFields,
> {
  /**
   * The store's state.
   * @remarks `AutosuggestState`
   * @fumadocsType `AutosuggestState`
   */
  state: AutosuggestState<Kind, AddressFieldValues<Fields>>;
  /**
   * Call `setInput` on typing, `select` on a pick, `setOpen` when your popup opens or closes.
   * @remarks `AddressAutosuggest`
   * @fumadocsType `AddressAutosuggest`
   */
  store: AddressAutosuggest<Kind, Fields>;
  /**
   * Point this at the DOM input your component library renders, so the caret moves into the gap
   * after a pick (e.g. `ref={(antd) => { inputRef.current = antd?.input ?? null }}`). The caret
   * only moves while the input has focus, so keep focus there when a suggestion is clicked.
   */
  inputRef: RefObject<HTMLInputElement | null>;
}

/** `useAddressAutosuggest`, plus the id controls `AddressInput` needs for its form. */
export function useAutosuggest<Kind extends SearchKind, Fields extends AddressFields>(
  options: UseAddressAutosuggestOptions<Kind, Fields>,
): UseAddressAutosuggestResult<Kind, Fields> & { ids: AddressIdControls } {
  const { addressId, defaultAddressId, onAddressIdChange, ...storeOptions } = options;
  const { store, state } = useAutosuggestStore<Kind, Fields>(storeOptions);
  const inputRef = useRef<HTMLInputElement | null>(null);
  useCaretPlacement(inputRef, state.caret, state.value);
  const ids = useAddressId(store, state, { addressId, defaultAddressId, onAddressIdChange });
  return { state, store, inputRef, ids };
}

/**
 * The address autosuggest without any UI, for wiring into a component library's own
 * autocomplete (antd, MUI, Mantine…). It adds no ARIA or keyboard handling; your
 * component provides those. Takes the same options as `<AddressInput>`.
 * @fumadocsType `(options?: UseAddressAutosuggestOptions) => UseAddressAutosuggestResult`
 */
export function useAddressAutosuggest<
  Kind extends SearchKind = "address",
  Fields extends AddressFields = AddressFields,
>(
  options: UseAddressAutosuggestOptions<Kind, Fields> = {},
): UseAddressAutosuggestResult<Kind, Fields> {
  const { state, store, inputRef } = useAutosuggest(options);
  return { state, store, inputRef };
}
