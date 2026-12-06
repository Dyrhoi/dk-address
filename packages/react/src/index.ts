import {
  AddressInputClear,
  AddressInputControl,
  AddressInputEmpty,
  AddressInputInput,
  AddressInputItem,
  AddressInputLabel,
  AddressInputList,
  AddressInputPopup,
  AddressInputRoot,
  AddressInputStatus,
} from "./address-input.tsx";

// Put together outside the "use client" module: there, a Server Component would read
// `AddressInput.Label` as undefined. Here, each part is a client reference of its own.
/**
 * Headless address autosuggest for KDS Adressevælger. Every part takes `className` and
 * `style` (plain, or a function of the part's state) and its element's props.
 *
 * ```tsx
 * <AddressInput onSelect={(selection) => save(selection.details)}>
 *   <AddressInput.Label>Address</AddressInput.Label>
 *   <AddressInput.Control>
 *     <AddressInput.Input />
 *     <AddressInput.Clear>×</AddressInput.Clear>
 *   </AddressInput.Control>
 *   <AddressInput.Popup>
 *     <AddressInput.Empty>No addresses found.</AddressInput.Empty>
 *     <AddressInput.List />
 *   </AddressInput.Popup>
 * </AddressInput>
 * ```
 */
export const AddressInput = Object.assign(AddressInputRoot, {
  Label: AddressInputLabel,
  Control: AddressInputControl,
  Input: AddressInputInput,
  Clear: AddressInputClear,
  Popup: AddressInputPopup,
  Status: AddressInputStatus,
  Empty: AddressInputEmpty,
  List: AddressInputList,
  Item: AddressInputItem,
});
export {
  useAddressFields,
  useAddressInput,
  type AddressFieldProps,
  type AddressInputClearProps,
  type AddressInputControlProps,
  type AddressInputEmptyProps,
  type AddressInputInputProps,
  type AddressInputItemProps,
  type AddressInputLabelProps,
  type AddressInputListProps,
  type AddressInputOwnProps,
  type AddressInputPopupProps,
  type AddressInputProps,
  type AddressInputShape,
  type AddressInputStatusProps,
  type UseAddressFieldsResult,
  type UseAddressInputResult,
} from "./address-input.tsx";
export {
  addressInputOptions,
  type AddressInputOptionsWithFields,
  type AddressInputOptionsWithoutFields,
} from "./options.ts";
export {
  useAddressAutosuggest,
  type UseAddressAutosuggestOptions,
  type UseAddressAutosuggestResult,
} from "./use-address-autosuggest.ts";
export type { AddressIdOptions } from "./use-address-id.ts";
export { suggestionKey } from "@dk-address/client";
export type {
  AccessAddress,
  AccessAddressSuggestion,
  Address,
  AddressSuggestion,
  AdressevaelgerClient,
  AdressevaelgerError,
  AdressevaelgerErrorReason,
  Place,
  Position,
  PostalArea,
  RequestErrorReason,
  SearchKind,
  Suggestion,
  SuggestionType,
} from "@dk-address/client";
export { addressFields } from "@dk-address/core";
export type {
  AddressAutosuggest,
  AddressField,
  AddressFields,
  AddressFieldsBuilder,
  AddressFieldValues,
  AddressPart,
  AddressStreetField,
  AutosuggestBaseOptions,
  AutosuggestOptions,
  AutosuggestState,
  FailedSelection,
  FieldOptions,
  LoadedSelection,
  LoadingSelection,
  SearchStatus,
  SelectByIdResult,
  SelectedDetails,
  SelectedSuggestion,
  Selection,
} from "@dk-address/core";
