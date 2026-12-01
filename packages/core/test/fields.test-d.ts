// Type tests for addressFields(). `bun run typecheck` checks this file; Vitest doesn't run it.
// Each @ts-expect-error has to stay an error, and the messages are what editors show.
import { expectTypeOf } from "vitest";
import { addressFields, type AddressFields, type AddressFieldValues } from "../src/index.ts";

const start = addressFields();

const delivery = start
  .field("line1", "street houseNumber")
  .field("floor", "floor")
  .field("door", "door")
  .field("postal", "postalCode city");

expectTypeOf<AddressFieldValues<typeof delivery>>().toEqualTypeOf<{
  line1: string;
  floor: string;
  door: string;
  postal: string;
}>();
expectTypeOf(delivery).toExtend<AddressFields>();

// A field may skip parts, and the definition can stop anywhere.
start.field("line1", "street houseNumber floor door").field("postal", "postalCode city");
start.field("city", "city");

// The mistakes, each with its message.
// @ts-expect-error out of order
start.field("a", "houseNumber street");
expectTypeOf<
  Parameters<typeof start.field<"a", "houseNumber street">>[1]
>().toEqualTypeOf<'"street" goes before "houseNumber"'>();

// @ts-expect-error not next to each other
start.field("a", "street postalCode");
expectTypeOf<
  Parameters<typeof start.field<"a", "street postalCode">>[1]
>().toEqualTypeOf<'"street" and "postalCode" aren\'t next to each other: put "houseNumber floor door supplementaryTownName" between them, or split them into two fields'>();

// @ts-expect-error twice
start.field("a", "street street");
expectTypeOf<
  Parameters<typeof start.field<"a", "street street">>[1]
>().toEqualTypeOf<'"street" is in this field twice'>();

// @ts-expect-error a typo
start.field("a", "street houseNumbr");
expectTypeOf<
  Parameters<typeof start.field<"a", "street houseNumbr">>[1]
>().toEqualTypeOf<'"houseNumbr" isn\'t an address part'>();

// @ts-expect-error two spaces
start.field("a", "street  houseNumber");
expectTypeOf<
  Parameters<typeof start.field<"a", "street  houseNumber">>[1]
>().toEqualTypeOf<"Separate the parts with single spaces">();

const line1 = start.field("line1", "street houseNumber floor");

// @ts-expect-error a part another field holds
line1.field("b", "floor");
expectTypeOf<
  Parameters<typeof line1.field<"b", "floor door">>[1]
>().toEqualTypeOf<'"floor" is already in "line1"'>();

const postal = start.field("postal", "postalCode");

// @ts-expect-error a part that goes before the fields above
postal.field("line1", "street");
expectTypeOf<
  Parameters<typeof postal.field<"line1", "street">>[1]
>().toEqualTypeOf<'"street" goes before the fields above it'>();

// @ts-expect-error a name that's taken
line1.field("line1", "door");
expectTypeOf<
  Parameters<typeof line1.field<"line1", "door">>[0]
>().toEqualTypeOf<'"line1" is already a field'>();

// While someone types, editors suggest only what can come next.
const unit = start.field("line1", "street houseNumber").field("unit", "floor door");
expectTypeOf<Parameters<typeof unit.field<"postal", "">>[1]>().toEqualTypeOf<
  | "supplementaryTownName"
  | "supplementaryTownName postalCode"
  | "supplementaryTownName postalCode city"
  | "postalCode"
  | "postalCode city"
  | "city"
>();
expectTypeOf<Parameters<typeof unit.field<"postal", "postalCode c">>[1]>().toEqualTypeOf<
  | "supplementaryTownName"
  | "supplementaryTownName postalCode"
  | "supplementaryTownName postalCode city"
  | "postalCode"
  | "postalCode city"
  | "city"
>();
