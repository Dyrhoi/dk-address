import "./elements.ts";

export type {
  AddressIdChangeEvent,
  AddressSelectEvent,
  DkAddressElement,
  StateChangeEvent,
} from "./elements.ts";
export { createClient, suggestionKey } from "@dk-address/client";
export type {
  AccessAddress,
  AccessAddressSuggestion,
  Address,
  AddressSuggestion,
  AdressevaelgerClient,
  AdressevaelgerError,
  AdressevaelgerErrorReason,
  ClientOptions,
  Place,
  Position,
  PostalArea,
  RequestErrorReason,
  SearchKind,
  Suggestion,
  SuggestionType,
} from "@dk-address/client";
export type {
  AutosuggestState,
  FailedSelection,
  LoadedSelection,
  LoadingSelection,
  SearchStatus,
  SelectByIdResult,
  SelectedDetails,
  SelectedSuggestion,
  Selection,
} from "@dk-address/core";
