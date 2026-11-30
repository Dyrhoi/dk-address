// Type tests for the store's fields mode. `bun run typecheck` checks this file; Vitest doesn't
// run it. Each @ts-expect-error has to stay an error.
import { expectTypeOf } from "vitest";
import {
  addressFields,
  createAddressAutosuggest,
  type AddressAutosuggest,
  type AddressStreetField,
  type AutosuggestOptions,
  type AutosuggestState,
} from "../src/index.ts";

const delivery = addressFields()
  .field("line1", "street houseNumber")
  .field("floor", "floor")
  .field("door", "door")
  .field("postal", "postalCode city");

expectTypeOf<AddressStreetField<typeof delivery>>().toEqualTypeOf<"line1">();

const store = createAddressAutosuggest({ fields: delivery, searchField: "line1" });
expectTypeOf(store.getState().fields).toEqualTypeOf<{
  line1: string;
  floor: string;
  door: string;
  postal: string;
}>();
store.setField("floor", "st");
// @ts-expect-error not a field
store.setField("flor", "st");

// A store or options typed for a definition can go where any store or options go.
expectTypeOf(store).toExtend<AddressAutosuggest>();
expectTypeOf(store.getState()).toExtend<AutosuggestState>();
expectTypeOf<AutosuggestOptions<typeof delivery>>().toExtend<AutosuggestOptions>();

// @ts-expect-error the search field has to be the one holding street
createAddressAutosuggest({ fields: delivery, searchField: "postal" });

// @ts-expect-error the fields are filled from the details
createAddressAutosuggest({ fields: delivery, fetchDetails: false });
createAddressAutosuggest({ fields: delivery, fetchDetails: true });

// Without a field holding street, there's nothing for the input to turn into.
const postalOnly = addressFields().field("postal", "postalCode city");
expectTypeOf<AddressStreetField<typeof postalOnly>>().toEqualTypeOf<never>();
// @ts-expect-error no field holds street
createAddressAutosuggest({ fields: postalOnly, searchField: "postal" });

// Without fields, everything is as before.
const plain = createAddressAutosuggest({ fetchDetails: false });
expectTypeOf(plain.getState().fields).toEqualTypeOf<Record<string, string>>();
