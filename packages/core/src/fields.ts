import type { AccessAddress, Address } from "@dk-address/client";

// The parts of a Danish address, in the order KDS writes them in a label:
// "Vesterbrogade 28, st. 1, Humlum, 1620 København V".
const parts = [
  "street",
  "houseNumber",
  "floor",
  "door",
  "supplementaryTownName",
  "postalCode",
  "city",
] as const;

/** One part of a Danish address. */
export type AddressPart = (typeof parts)[number];

/** One field of a definition: its name and the parts it holds, in KDS order. */
export interface AddressField {
  name: string;
  parts: readonly AddressPart[];
}

// The types below check a definition while it's written: each field holds an unbroken stretch
// of the parts, in KDS order, after the fields before it. Instead of the error TypeScript would
// give, a mistake is reported with a message that says what to change.

type Parts = [...typeof parts];

type Join<T extends string[]> = T extends [
  infer Head extends string,
  ...infer Tail extends string[],
]
  ? Tail extends []
    ? Head
    : `${Head} ${Join<Tail>}`
  : never;

type Prefixes<T extends string[]> = T extends [...infer Init extends string[], string]
  ? Join<T> | Prefixes<Init>
  : never;

/** Every unbroken stretch of `T`, as space-separated strings: what a field can hold. */
type Stretches<T extends string[]> = T extends [string, ...infer Tail extends string[]]
  ? Prefixes<T> | Stretches<Tail>
  : never;

type Split<S extends string> = S extends `${infer Head} ${infer Tail}`
  ? [Head, ...Split<Tail>]
  : [S];

/** `P` and the parts after it. */
type From<P, T extends AddressPart[] = Parts> = T extends [
  infer Head,
  ...infer Tail extends AddressPart[],
]
  ? Head extends P
    ? T
    : From<P, Tail>
  : [];

type Next<P> = From<P> extends [unknown, infer N, ...unknown[]] ? N : never;

type Until<T extends AddressPart[], P> = T extends [
  infer Head extends AddressPart,
  ...infer Tail extends AddressPart[],
]
  ? Head extends P
    ? []
    : [Head, ...Until<Tail, P>]
  : [];

/** The parts between `A` and `B`. */
type Between<A, B> =
  From<A> extends [unknown, ...infer Tail extends AddressPart[]] ? Until<Tail, B> : [];

type Last<T extends string[]> = T extends [...string[], infer L extends string] ? L : never;

/** The parts left for the next field once `S` is taken. */
type After<S extends string> =
  From<Last<Split<S>>> extends [unknown, ...infer Rest extends AddressPart[]] ? Rest : [];

/** The field among `Defined` that holds `P`. */
type Owner<Defined, P> = {
  [K in keyof Defined]: P extends Split<Defined[K] & string>[number] ? K : never;
}[keyof Defined];

type UnknownWords<W extends string[]> = {
  [I in keyof W]: W[I] extends AddressPart ? never : W[I];
}[number];

/** Why the parts of one field aren't an unbroken stretch in KDS order, or `never`. */
type OrderError<W> = W extends [
  infer A extends AddressPart,
  infer B extends AddressPart,
  ...infer Tail extends AddressPart[],
]
  ? B extends Next<A>
    ? OrderError<[B, ...Tail]>
    : B extends A
      ? `"${A}" is in this field twice`
      : B extends From<A>[number]
        ? `"${A}" and "${B}" aren't next to each other: put "${Join<Between<A, B>>}" between them, or split them into two fields`
        : `"${B}" goes before "${A}"`
  : never;

/** Why `S` can't be the next field's parts. */
type Explain<
  Rest extends AddressPart[],
  Defined,
  S extends string,
  W extends string[] = Split<S>,
> = [UnknownWords<W>] extends [never]
  ? [OrderError<W>] extends [never]
    ? [Owner<Defined, W[0]>] extends [never]
      ? W[0] extends Rest[number]
        ? never
        : `"${W[0]}" goes before the fields above it`
      : `"${W[0]}" is already in "${Owner<Defined, W[0]> & string}"`
    : OrderError<W>
  : "" extends UnknownWords<W>
    ? "Separate the parts with single spaces"
    : `"${UnknownWords<W> & string}" isn't an address part`;

/**
 * `S` when it is a valid next field. While `S` is still the start of one (someone is typing),
 * the valid ones, so editors suggest only those. Otherwise the reason it can't be.
 */
type Check<Rest extends AddressPart[], Defined, S extends string> =
  S extends Stretches<Rest>
    ? S
    : [Extract<Stretches<Rest>, `${S}${string}`>] extends [never]
      ? Explain<Rest, Defined, S>
      : Stretches<Rest>;

/** How an address is split into fields. Make one with `addressFields()`. */
export interface AddressFields<Values extends Record<string, string> = Record<string, string>> {
  /** The fields, in the order they were added. */
  readonly fields: readonly AddressField[];
  /**
   * One string per field. A field with several parts reads like that stretch of KDS's label
   * (`"Vesterbrogade 28, st. 1"`, `"1620 København V"`); a field with one part has DAR's value
   * for it (`"st"`). Parts the address doesn't have are left out, so such a field can be `""`.
   */
  format(details: Address | AccessAddress): Values;
}

/**
 * What `addressFields()` returns. Every step is a complete definition; `.field()` returns a new
 * one with the field added.
 */
export interface AddressFieldsBuilder<
  Rest extends AddressPart[],
  Defined extends Record<string, string>,
> extends AddressFields<{ [K in keyof Defined]: string }> {
  /**
   * Add a field holding an unbroken stretch of the parts, after the fields before it, as one
   * space-separated string: `"street houseNumber"`. Editors suggest only the valid ones.
   */
  field<const Name extends string, const S extends Stretches<Rest> | (string & {})>(
    name: Name extends keyof Defined ? `"${Name}" is already a field` : Name,
    parts: Check<Rest, Defined, S>,
  ): AddressFieldsBuilder<After<S>, Defined & Record<Name, S>>;
}

/** The values a definition's `format` returns. */
export type AddressFieldValues<Fields extends AddressFields> = ReturnType<Fields["format"]>;

type Values = Record<AddressPart, string | null>;

function values(details: Address | AccessAddress): Values {
  const accessAddress = details.type === "address" ? details.accessAddress : details;
  return {
    street: accessAddress.streetName,
    houseNumber: accessAddress.houseNumber,
    floor: details.type === "address" ? details.floor : null,
    door: details.type === "address" ? details.door : null,
    supplementaryTownName: accessAddress.supplementaryTownName,
    postalCode: accessAddress.postalCode.code,
    city: accessAddress.postalCode.name,
  };
}

// KDS joins the parts of a group with a space and the groups with a comma:
// "Vesterbrogade 28" "st. 1" "Humlum" "1620 København V".
const groups: Record<AddressPart, number> = {
  street: 0,
  houseNumber: 0,
  floor: 1,
  door: 1,
  supplementaryTownName: 2,
  postalCode: 3,
  city: 3,
};

function formatField(fieldParts: readonly AddressPart[], from: Values): string {
  const [only] = fieldParts;
  if (fieldParts.length === 1 && only) return from[only] ?? "";
  let text = "";
  let group = -1;
  for (const part of fieldParts) {
    const value = from[part];
    if (!value) continue;
    const written = part === "floor" ? `${value}.` : value;
    text += text === "" ? written : `${groups[part] === group ? " " : ", "}${written}`;
    group = groups[part];
  }
  return text;
}

// At runtime a definition is only its fields: the types check the parts while it's written.
interface Definition {
  fields: readonly AddressField[];
  field(name: string, fieldParts: string): Definition;
  format(details: Address | AccessAddress): Record<string, string>;
}

function define(fields: readonly AddressField[]): Definition {
  return {
    fields,
    field: (name, fieldParts) =>
      define([...fields, { name, parts: fieldParts.split(" ") as AddressPart[] }]),
    format(details) {
      const from = values(details);
      return Object.fromEntries(
        fields.map((field) => [field.name, formatField(field.parts, from)]),
      );
    },
  };
}

/**
 * Define how an address is split into fields. Name each field and give it an unbroken stretch
 * of `street houseNumber floor door supplementaryTownName postalCode city`, in that order, after
 * the fields before it. Leave out the parts you don't need.
 *
 * ```ts
 * const delivery = addressFields()
 *   .field("line1", "street houseNumber")
 *   .field("floor", "floor")
 *   .field("door", "door")
 *   .field("postal", "postalCode city");
 *
 * delivery.format(address);
 * // { line1: "Vesterbrogade 28", floor: "st", door: "1", postal: "1620 København V" }
 * ```
 */
export function addressFields(): AddressFieldsBuilder<Parts, Record<never, never>> {
  return define([]) as unknown as AddressFieldsBuilder<Parts, Record<never, never>>;
}
