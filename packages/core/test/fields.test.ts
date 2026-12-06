import { describe, expect, test } from "vitest";
import { createClient, type AccessAddress, type Address } from "@dk-address/client";
import { normalizeAccessAddress } from "@dk-address/client/internal";
import { fixtureFetch } from "@repo/kds-fixtures";
import { addressFields } from "../src/index.ts";

const client = createClient({
  fetch: fixtureFetch(
    "access-address",
    "access-address-units",
    "address-humlum",
    "address-vesterbrogade-2a-kl",
  ),
});

async function load(): Promise<{
  units: Address[];
  humlum: Address;
  basement: Address;
  accessAddress: AccessAddress;
}> {
  const [units, humlum, basement, accessAddress] = await Promise.all([
    client.getAccessAddressUnits("0a3f507b-234e-32b8-e044-0003ba298018"),
    client.getAddress("0a3f50be-ebf7-32b8-e044-0003ba298018"),
    client.getAddress("0a3f50a1-90c4-32b8-e044-0003ba298018"),
    client.getAccessAddress("0a3f507b-234e-32b8-e044-0003ba298018"),
  ]);
  if (!humlum || !basement || !accessAddress) throw new Error("Missing fixture");
  return { units, humlum, basement, accessAddress };
}

function unit(units: Address[], label: string): Address {
  const found = units.find((address) => address.label === label);
  if (!found) throw new Error(`No unit ${label}`);
  return found;
}

describe("addressFields", () => {
  test("one field with every part reads like KDS's label", async () => {
    const { units, humlum, basement } = await load();
    const whole = addressFields().field(
      "address",
      "street houseNumber floor door supplementaryTownName postalCode city",
    );
    const addresses = [...units, humlum, basement];
    expect(addresses).toHaveLength(16);
    for (const address of addresses) {
      expect(whole.format(address).address).toBe(address.label);
      const accessAddress = normalizeAccessAddress(address.raw.husnummer);
      expect(whole.format(accessAddress).address).toBe(accessAddress.label);
    }
  });

  test("splits an address into the fields you define", async () => {
    const { units } = await load();
    const delivery = addressFields()
      .field("line1", "street houseNumber")
      .field("floor", "floor")
      .field("door", "door")
      .field("postal", "postalCode city");
    expect(delivery.format(unit(units, "Vesterbrogade 28, st. 1, 1620 København V"))).toEqual({
      line1: "Vesterbrogade 28",
      floor: "st",
      door: "1",
      postal: "1620 København V",
    });
  });

  test("a field with several parts is written like KDS, a single part is DAR's value", async () => {
    const { units, basement } = await load();
    const simple = addressFields()
      .field("addressLine", "street houseNumber floor door")
      .field("postalCode", "postalCode")
      .field("city", "city");
    expect(simple.format(basement)).toEqual({
      addressLine: "Vesterbrogade 2A, kl. 2",
      postalCode: "1620",
      city: "København V",
    });
    expect(simple.format(unit(units, "Vesterbrogade 28, st., 1620 København V")).addressLine).toBe(
      "Vesterbrogade 28, st.",
    );

    const unitField = addressFields().field("unit", "floor door");
    expect(unitField.format(unit(units, "Vesterbrogade 28, 1. tv, 1620 København V"))).toEqual({
      unit: "1. tv",
    });
  });

  test("every part in a field of its own", async () => {
    const { basement } = await load();
    const separate = addressFields()
      .field("street", "street")
      .field("houseNumber", "houseNumber")
      .field("floor", "floor")
      .field("door", "door")
      .field("supplementaryTownName", "supplementaryTownName")
      .field("postalCode", "postalCode")
      .field("city", "city");
    expect(separate.format(basement)).toEqual({
      street: "Vesterbrogade",
      houseNumber: "2A",
      floor: "kl",
      door: "2",
      supplementaryTownName: "",
      postalCode: "1620",
      city: "København V",
    });
  });

  test("parts an address doesn't have are left out", async () => {
    const { units, humlum, accessAddress } = await load();
    const fields = addressFields()
      .field("line1", "street houseNumber floor door supplementaryTownName")
      .field("postal", "postalCode city");
    expect(fields.format(humlum)).toEqual({
      line1: "Vesterbrogade 2, Humlum",
      postal: "7600 Struer",
    });

    const unitField = addressFields()
      .field("line1", "street houseNumber")
      .field("unit", "floor door");
    expect(unitField.format(accessAddress)).toEqual({ line1: "Vesterbrogade 28", unit: "" });
    expect(unitField.format(unit(units, "Vesterbrogade 28, 1620 København V")).unit).toBe("");
  });

  test("lists its fields, and adding one leaves the definition it came from as it was", () => {
    const line = addressFields().field("line1", "street houseNumber");
    const withPostal = line.field("postal", "postalCode city");
    expect(line.fields).toEqual([{ name: "line1", parts: ["street", "houseNumber"] }]);
    expect(withPostal.fields).toEqual([
      { name: "line1", parts: ["street", "houseNumber"] },
      { name: "postal", parts: ["postalCode", "city"] },
    ]);
  });
});
