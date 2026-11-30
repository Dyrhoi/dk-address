// Type tests for AddressInput with fields. `bun run typecheck` checks this file; Vitest doesn't
// run it. Each @ts-expect-error has to stay an error.
import { expectTypeOf } from "vitest";
import {
  AddressInput,
  addressFields,
  useAddressAutosuggest,
  useAddressFields,
  type AddressInputProps,
} from "../src/index.ts";

const delivery = addressFields()
  .field("line1", "street houseNumber")
  .field("floor", "floor")
  .field("door", "door")
  .field("postal", "postalCode city");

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

  const { state, store } = useAddressAutosuggest({ fields: delivery, searchField: "line1" });
  expectTypeOf(state.fields.postal).toEqualTypeOf<string>();
  // @ts-expect-error not a field
  store.setField("flor", "st");

  return (
    <>
      <AddressInput fields={delivery} searchField="line1" />
      {/* @ts-expect-error the search field has to be the one holding street */}
      <AddressInput fields={delivery} searchField="postal" />
      {/* @ts-expect-error the fields are filled from the details */}
      <AddressInput fields={delivery} fetchDetails={false} />
      <AddressInput fetchDetails={false} />
    </>
  );
}

// Props typed without a definition still work as before.
expectTypeOf<AddressInputProps["fetchDetails"]>().toEqualTypeOf<boolean | undefined>();
expectTypeOf<AddressInputProps<typeof delivery>>().toExtend<AddressInputProps>();
