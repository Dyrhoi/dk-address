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
  Address,
  AdressevaelgerClient,
  ClientOptions,
  SearchKind,
  Suggestion,
  SuggestionType,
} from "@dk-address/client";
export type { AutosuggestState, Selection } from "@dk-address/core";
