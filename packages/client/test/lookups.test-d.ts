// Type tests for lookups and municipality codes. `bun run typecheck` checks this file; Vitest
// doesn't run it. Each @ts-expect-error has to stay an error.
import { expectTypeOf } from "vitest";
import {
  createClient,
  isMunicipalityCode,
  type AccessAddress,
  type Address,
  type MunicipalityCode,
  type Street,
} from "../src/index.ts";

declare const address: Address;
const client = createClient();

// Ids are plain strings, from a suggestion, a form or a database. A lookup that finds nothing is
// `null` or `[]`, never an error.
expectTypeOf(
  client.getAddress("0a3f50a1-919f-32b8-e044-0003ba298018"),
).resolves.toEqualTypeOf<Address | null>();
expectTypeOf(
  client.getAccessAddress(address.accessAddressId),
).resolves.toEqualTypeOf<AccessAddress | null>();
expectTypeOf(client.getStreet("")).resolves.toEqualTypeOf<Street | null>();
expectTypeOf(client.getAddresses([address.id])).resolves.toEqualTypeOf<Address[]>();
expectTypeOf(address.id).toEqualTypeOf<string>();

void client.search("Vesterbrogade", { municipalityCodes: ["0101", "0411"] });
// @ts-expect-error codes have four digits, as DAR writes them
void client.search("Vesterbrogade", { municipalityCodes: ["101"] });
// @ts-expect-error not a municipality
void client.search("Vesterbrogade", { municipalityCodes: ["0100"] });
expectTypeOf(address.municipalityCode).toEqualTypeOf<MunicipalityCode | null>();

const code: string = "0101";
if (isMunicipalityCode(code)) expectTypeOf(code).toEqualTypeOf<MunicipalityCode>();
