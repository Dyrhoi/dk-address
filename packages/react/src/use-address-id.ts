"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { SearchKind } from "@dk-address/client";
import type { AddressAutosuggest, AutosuggestState, Selection } from "@dk-address/core";

/** Bind the field to an address id, for form libraries. */
export interface AddressIdOptions<Kind extends SearchKind = SearchKind> {
  /**
   * The id of a saved address, filled in on mount. `AddressInput` also fills it in again when its
   * form resets. Ignored when `addressId` is set.
   */
  defaultAddressId?: string;
  /**
   * The picked address's id. When it changes, the field fills from KDS without opening the list
   * or taking focus, and `""` empties it. An id equal to the last one set or reported does
   * nothing, so passing back what `onAddressIdChange` gave never touches what is being typed.
   */
  addressId?: string;
  /**
   * Called when the picked address's id changes: after a pick, once a set id is filled in, and
   * with `""` when the text is edited or cleared.
   */
  // A method, so props typed for one kind still fit the general types, as `onSelect` does.
  onAddressIdChange?(id: string, selection: Selection<Kind> | null): void;
}

export interface AddressIdControls {
  /** Empty the field, and forget an id still being looked up. */
  clear(): void;
  /** Fill the field from `id`, or empty it for `""`, unless that id was the last one set or reported. */
  setAddressId(id: string): void;
}

/** The id last reported, and the id last set or reported, which a lookup may still be fetching. */
interface Ids {
  reported: string;
  wanted: string;
}

/** The picked address's id, or `""`. */
export function addressIdOf(state: AutosuggestState): string {
  return state.selection?.suggestion.id ?? "";
}

function setAddressId(store: AddressAutosuggest, ids: Ids, id: string) {
  if (id === ids.wanted) return;
  ids.wanted = id;
  if (!id) store.clear();
  else if (id !== addressIdOf(store.getState())) void store.selectById(id);
}

/** Keep the store and an address id in step: apply `addressId` when it changes, and report changes. */
export function useAddressId(
  store: AddressAutosuggest,
  state: AutosuggestState,
  { addressId, defaultAddressId, onAddressIdChange }: AddressIdOptions,
): AddressIdControls {
  const ids = useRef<Ids>({ reported: "", wanted: "" });
  const [startId] = useState(() => addressId ?? defaultAddressId);

  const onChange = useRef(onAddressIdChange);
  useLayoutEffect(() => {
    onChange.current = onAddressIdChange;
  });

  const id = addressIdOf(state);
  useEffect(() => {
    if (id === ids.current.reported) return;
    ids.current = { reported: id, wanted: id };
    onChange.current?.(id, store.getState().selection);
  }, [id, store]);

  const next = addressId ?? startId;
  useEffect(() => {
    if (next !== undefined) setAddressId(store, ids.current, next);
  }, [next, store]);

  // Unmounting stops the store's lookups, so a remount (as in StrictMode) has to start them again.
  useEffect(
    () => () => {
      ids.current.wanted = ids.current.reported;
    },
    [store],
  );

  const [controls] = useState<AddressIdControls>(() => ({
    clear() {
      store.clear();
      ids.current.wanted = "";
    },
    setAddressId: (id) => setAddressId(store, ids.current, id),
  }));
  return controls;
}
