// Type tests for AddressInput's options: fields, kind and addressInputOptions(). `bun run
// typecheck` checks this file; Vitest doesn't run it. Each @ts-expect-error has to stay an error.
import { expectTypeOf } from "vitest";
import {
  AddressInput,
  addressFields,
  addressInputOptions,
  useAddressAutosuggest,
  useAddressFields,
  useAddressInput,
  type AccessAddress,
  type AccessAddressSuggestion,
  type Address,
  type AddressInputProps,
  type AddressSuggestion,
  type SelectByIdResult,
  type Selection,
} from "../src/index.ts";

const definition = addressFields()
  .field("line1", "street houseNumber")
  .field("floor", "floor")
  .field("door", "door")
  .field("postal", "postalCode city");

const delivery = addressInputOptions({ fields: definition, searchField: "line1" });
const access = addressInputOptions({ kind: "accessAddress" });

// @ts-expect-error the search field has to be the one holding street
addressInputOptions({ fields: definition, searchField: "postal" });
// @ts-expect-error a search field needs fields
addressInputOptions({ searchField: "line1" });

export function Checks() {
  const { field, values } = useAddressFields(delivery);
  expectTypeOf(values).toEqualTypeOf<{
    line1: string;
    floor: string;
    door: string;
    postal: string;
  }>();
  field("floor");
  // @ts-expect-error not a field
  field("flor");
  // @ts-expect-error takes the options, not the definition
  useAddressFields(definition);
  // @ts-expect-error options without fields have no fields to edit
  useAddressFields(access);

  const general = useAddressInput();
  expectTypeOf(general.state.selection).toEqualTypeOf<Selection | null>();
  const byAddress = useAddressInput(delivery);
  expectTypeOf(byAddress.state.fields.postal).toEqualTypeOf<string>();
  expectTypeOf(byAddress.selectById).returns.resolves.toEqualTypeOf<SelectByIdResult<"address">>();
  const byAccess = useAddressInput(access);
  if (byAccess.state.selection?.status === "success") {
    expectTypeOf(byAccess.state.selection.details).toEqualTypeOf<AccessAddress>();
    expectTypeOf(byAccess.state.selection.suggestion).toEqualTypeOf<AccessAddressSuggestion>();
  }

  const { state, store } = useAddressAutosuggest({ fields: definition, searchField: "line1" });
  expectTypeOf(state.fields.postal).toEqualTypeOf<string>();
  // @ts-expect-error not a field
  store.setField("flor", "st");
  if (state.selection?.status === "success") {
    expectTypeOf(state.selection.details).toEqualTypeOf<Address>();
  }

  return (
    <>
      <AddressInput {...delivery} />
      <AddressInput fields={definition} searchField="line1" />
      {/* @ts-expect-error the search field has to be the one holding street */}
      <AddressInput fields={definition} searchField="postal" />
      {/* @ts-expect-error a search field needs fields */}
      <AddressInput searchField="line1" />
      {/* @ts-expect-error details are always looked up */}
      <AddressInput fetchDetails={false} />
      <AddressInput
        onSelect={(selection) => {
          expectTypeOf(selection.details).toEqualTypeOf<Address>();
          expectTypeOf(selection.suggestion).toEqualTypeOf<AddressSuggestion>();
        }}
      />
      <AddressInput
        kind="accessAddress"
        onSelect={(selection) => {
          expectTypeOf(selection.details).toEqualTypeOf<AccessAddress>();
        }}
        onAddressIdChange={(id, selection) => {
          expectTypeOf(id).toEqualTypeOf<string>();
          expectTypeOf(selection).toEqualTypeOf<Selection<"accessAddress"> | null>();
        }}
      />
      <AddressInput
        onAddressIdChange={(id) => expectTypeOf(id).toEqualTypeOf<string>()}
        addressId="0a3f50a1-919f-32b8-e044-0003ba298018"
      />
      {/* @ts-expect-error codes have four digits, as DAR writes them */}
      <AddressInput municipalityCodes={["101"]} />
    </>
  );
}

// Props typed by a kind and fields still pass where the general ones are taken.
expectTypeOf<AddressInputProps<"accessAddress", typeof definition>>().toExtend<AddressInputProps>();
expectTypeOf(delivery).toExtend<AddressInputProps>();
