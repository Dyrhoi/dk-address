// Type tests for the store's options and state. `bun run typecheck` checks this file; Vitest
// doesn't run it. Each @ts-expect-error has to stay an error.
import { expectTypeOf } from "vitest";
import type {
  AccessAddress,
  AccessAddressSuggestion,
  Address,
  AddressClientError,
} from "@dk-address/client";
import {
  addressFields,
  createAddressAutosuggest,
  type AddressAutosuggest,
  type AddressStreetField,
  type AutosuggestOptions,
  type AutosuggestState,
  type SelectedDetails,
  type Selection,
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

// A store or options typed for a kind or a definition can go where any store or options go.
expectTypeOf(store).toExtend<AddressAutosuggest>();
expectTypeOf(store.getState()).toExtend<AutosuggestState>();
expectTypeOf<AutosuggestOptions<"address", typeof delivery>>().toExtend<AutosuggestOptions>();
expectTypeOf(createAddressAutosuggest({ kind: "accessAddress" })).toExtend<AddressAutosuggest>();

// @ts-expect-error the search field has to be the one holding street
createAddressAutosuggest({ fields: delivery, searchField: "postal" });

// Without a field holding street, there's nothing for the input to turn into.
const postalOnly = addressFields().field("postal", "postalCode city");
expectTypeOf<AddressStreetField<typeof postalOnly>>().toEqualTypeOf<never>();
// @ts-expect-error no field holds street
createAddressAutosuggest({ fields: postalOnly, searchField: "postal" });

// @ts-expect-error a search field needs fields
createAddressAutosuggest({ searchField: "line1" });
// @ts-expect-error the details are always looked up
createAddressAutosuggest({ fetchDetails: false });

// Without fields, the values are plain strings by name.
const plain = createAddressAutosuggest();
expectTypeOf(plain.getState().fields).toEqualTypeOf<Record<string, string>>();

// The kind decides what a pick finishes on: an address unless it says otherwise.
expectTypeOf(plain.getState().selection).toEqualTypeOf<Selection<"address"> | null>();
createAddressAutosuggest({
  onSelect(selection) {
    expectTypeOf(selection.details).toEqualTypeOf<Address>();
    expectTypeOf(selection.details.floor).toEqualTypeOf<string | null>();
  },
});
createAddressAutosuggest({
  kind: "accessAddress",
  onSelect(selection) {
    expectTypeOf(selection.details).toEqualTypeOf<AccessAddress>();
    expectTypeOf(selection.suggestion).toEqualTypeOf<AccessAddressSuggestion>();
  },
});
declare const someKind: "address" | "accessAddress";
createAddressAutosuggest({
  kind: someKind,
  onSelect(selection) {
    expectTypeOf(selection.details).toEqualTypeOf<Address | AccessAddress>();
    // Fields every address has need no narrowing.
    expectTypeOf(selection.details.postal.code).toEqualTypeOf<string>();
  },
});

// `status` decides which of `details` and `error` is set.
declare const selection: Selection<"address">;
if (selection.status === "success") {
  expectTypeOf(selection.details).toEqualTypeOf<Address>();
  expectTypeOf(selection.error).toEqualTypeOf<null>();
} else if (selection.status === "error") {
  expectTypeOf(selection.details).toEqualTypeOf<null>();
  expectTypeOf(selection.error).toEqualTypeOf<AddressClientError>();
} else if (selection.status === "not-found") {
  expectTypeOf(selection.details).toEqualTypeOf<null>();
  expectTypeOf(selection.error).toEqualTypeOf<null>();
}
expectTypeOf(selection.details).toEqualTypeOf<SelectedDetails<"address"> | null>();

// The search's error is set exactly when its status is `error`.
const state = plain.getState();
if (state.status === "error") {
  expectTypeOf(state.error).toEqualTypeOf<AddressClientError>();
} else {
  expectTypeOf(state.error).toEqualTypeOf<null>();
}

// selectById says what happened instead of `null`.
void plain.selectById("id").then((result) => {
  if (result.status === "success") expectTypeOf(result.selection.details).toEqualTypeOf<Address>();
  if (result.status === "error") expectTypeOf(result.error).toEqualTypeOf<AddressClientError>();
  if (result.status === "not-found") expectTypeOf(result.selection).toEqualTypeOf<null>();
  expectTypeOf(result.status).toEqualTypeOf<"success" | "not-found" | "error" | "cancelled">();
});
