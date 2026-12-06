import "./elements.ts";

export type {
  AddressIdChangeEvent,
  AddressSelectEvent,
  DkAddressElement,
  DkAddressElementEventMap,
  StateChangeEvent,
} from "./elements.ts";
// Everything the element's properties, methods and events refer to, so a page imports from this
// package alone.
export {
  AddressClientError,
  createClient,
  isMunicipalityCode,
  suggestionKey,
} from "@dk-address/client";
export type * from "@dk-address/client";
export type {
  AutosuggestFields,
  AutosuggestState,
  AutosuggestStatus,
  Caret,
  FailedSelection,
  LoadedSelection,
  LoadingSelection,
  NotFoundSelection,
  SearchStatus,
  SelectByIdResult,
  SelectedDetails,
  SelectedSuggestion,
  Selection,
  Slot,
  SlotKind,
} from "@dk-address/core";
