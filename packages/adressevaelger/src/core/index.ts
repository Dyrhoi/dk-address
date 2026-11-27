export {
  createAddressAutosuggest,
  type AddressAutosuggest,
  type AutosuggestOptions,
  type AutosuggestState,
  type AutosuggestStatus,
  type Caret,
  type SelectedDetails,
  type SelectedSuggestion,
  type Selection,
} from "./store.ts";
export { matchHouseNumbers, mergeSuggestions } from "./house-numbers.ts";
export { planSelection, type SelectionPlan, type SlotKind, type SlotTemplate } from "./refine.ts";
export { readSlot, type Slot } from "./slot.ts";
export { suggestionKey } from "../client/normalize.ts";
