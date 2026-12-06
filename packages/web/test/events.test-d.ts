// Type tests for the element's events and properties. `bun run typecheck` checks this file; Vitest
// doesn't run it. Each @ts-expect-error has to stay an error.
import { expectTypeOf } from "vitest";
import type { AddressIdChangeEvent, AddressSelectEvent, StateChangeEvent } from "../src/index.ts";

const field = document.createElement("dk-address");
field.addEventListener("statechange", (event) => {
  expectTypeOf(event).toEqualTypeOf<StateChangeEvent>();
});
field.addEventListener("addressidchange", (event) => {
  expectTypeOf(event).toEqualTypeOf<AddressIdChangeEvent>();
  expectTypeOf(event.detail.value).toEqualTypeOf<string>();
});

// The events that bubble are typed on the elements around the field too; `statechange` isn't.
document.body.addEventListener("addressselect", (event) => {
  expectTypeOf(event).toEqualTypeOf<AddressSelectEvent>();
});
document.body.addEventListener("statechange", (event) => {
  expectTypeOf(event).toEqualTypeOf<Event>();
});

// Reading gives the attribute's codes as written; setting takes only known codes.
expectTypeOf(field.municipalityCodes).toEqualTypeOf<string[] | null>();
field.municipalityCodes = ["0101", "0147"];
// @ts-expect-error codes have four digits, as DAR writes them
field.municipalityCodes = ["101"];
