export {
  createAddressAutosuggest,
  type AddressAutosuggest,
  type AutosuggestBaseOptions,
  type AutosuggestFields,
  type AutosuggestOptions,
  type AutosuggestState,
  type AutosuggestStatus,
  type Caret,
  type FailedSelection,
  type FieldOptions,
  type LoadedSelection,
  type LoadingSelection,
  type SearchStatus,
  type SelectByIdResult,
  type SelectedDetails,
  type SelectedSuggestion,
  type Selection,
} from "./store.ts";
export {
  addressFields,
  type AddressField,
  type AddressFieldValues,
  type AddressFields,
  type AddressFieldsBuilder,
  type AddressPart,
  type AddressStreetField,
} from "./fields.ts";
export { matchHouseNumbers, mergeSuggestions } from "./house-numbers.ts";
export { planSelection, type SelectionPlan, type SlotKind, type SlotTemplate } from "./refine.ts";
export { readSlot, type Slot } from "./slot.ts";
export { suggestionKey } from "@dk-address/client";
