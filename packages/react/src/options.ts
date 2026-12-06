import type { SearchKind } from "@dk-address/client";
import type { AddressFields, AddressStreetField, AutosuggestBaseOptions } from "@dk-address/core";
import type { AddressIdOptions } from "./use-address-id.ts";
import type { UseAddressAutosuggestOptions } from "./use-address-autosuggest.ts";

/** Options with `fields`, as `addressInputOptions()` returns them. */
export type AddressInputOptionsWithFields<
  Kind extends SearchKind = SearchKind,
  Fields extends AddressFields = AddressFields,
> = AutosuggestBaseOptions<Kind> &
  AddressIdOptions<Kind> & {
    fields: Fields;
    searchField?: AddressStreetField<Fields>;
  };

/** Options without `fields`, as `addressInputOptions()` returns them. */
export type AddressInputOptionsWithoutFields<Kind extends SearchKind = SearchKind> =
  AutosuggestBaseOptions<Kind> &
    AddressIdOptions<Kind> & {
      fields?: undefined;
      searchField?: undefined;
    };

/**
 * Keep the options of one field in a typed object: spread it on `<AddressInput>`, and pass it to
 * `useAddressInput()` and `useAddressFields()` inside, so they're typed by its `kind` and
 * `fields`. It returns `options` as they are; the hooks check that they got the field's own.
 *
 * ```tsx
 * const delivery = addressInputOptions({
 *   fields: addressFields().field("line1", "street houseNumber").field("postal", "postalCode city"),
 *   searchField: "line1",
 * });
 *
 * <AddressInput {...delivery}>…</AddressInput>
 * const { field } = useAddressFields(delivery); // field("line1"), field("postal")
 * ```
 * @fumadocsType `(options: UseAddressAutosuggestOptions) => UseAddressAutosuggestOptions`
 */
export function addressInputOptions<
  Kind extends SearchKind = "address",
  Fields extends AddressFields = AddressFields,
>(
  options: AddressInputOptionsWithFields<Kind, Fields>,
): AddressInputOptionsWithFields<Kind, Fields>;
export function addressInputOptions<Kind extends SearchKind = "address">(
  options: AddressInputOptionsWithoutFields<Kind>,
): AddressInputOptionsWithoutFields<Kind>;
export function addressInputOptions(
  options: UseAddressAutosuggestOptions,
): UseAddressAutosuggestOptions {
  return options;
}
