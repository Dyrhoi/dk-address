import { describe, expect, test } from "vitest";
import { fixtureFetch, staticFetch } from "@repo/kds-fixtures";
import { AdressevaelgerError, createClient, isAbortError, sanitizeQuery } from "../src/index.ts";

const EMPTY = { status: "ok", beskrivelse: "", fund: [] };

describe("search", () => {
  test("normalizes streets in a postal area", async () => {
    const client = createClient({ fetch: fixtureFetch("search-vesterbrog") });
    const [first] = await client.search("Vesterbrog");
    expect(first).toEqual({
      type: "street",
      id: "60c6e9dd-9655-4d19-8df8-648ad40c1baf",
      label: "Vesterbrogade 1620 København V",
      streetName: "Vesterbrogade",
      postal: { code: "1620", name: "København V" },
      accessAddressCount: 343,
    });
  });

  test("normalizes mixed access addresses and addresses", async () => {
    const client = createClient({ fetch: fixtureFetch("search-vesterbrogade-street") });
    const results = await client.search("Vesterbrogade , 1620 København V");
    expect(results).toHaveLength(100);
    expect(results.find((s) => s.type === "address")).toMatchObject({
      label: "Vesterbrogade 1A, 1620 København V",
      accessAddressId: "0a3f507b-2321-32b8-e044-0003ba298018",
    });
    expect(results.find((s) => s.type === "accessAddress")).toMatchObject({
      label: "Vesterbrogade 1C, 1620 København V",
      streetName: "Vesterbrogade",
      houseNumber: "1C",
    });
  });

  test("reads camelCase fields on street names and street-name numbers", async () => {
    const client = createClient({ fetch: fixtureFetch("search-laerke", "search-christian-8") });
    expect((await client.search("lærke"))[0]).toEqual({
      type: "streetName",
      label: "Lærke Alle",
      streetName: "Lærke Alle",
    });
    expect((await client.search("christian 8"))[0]).toEqual({
      type: "streetNameNumber",
      label: "Christian 10 Gade 8",
      streetName: "Christian 10 Gade",
      houseNumber: "8",
    });
  });

  test("maps options to KDS query parameters", async () => {
    const fetch = staticFetch(EMPTY);
    const client = createClient({ fetch, token: "my-test-token" });
    await client.search("Vesterbrog", {
      kind: "accessAddress",
      limit: 5,
      municipalityCodes: ["101", 147],
      includeProvisional: true,
    });
    expect(fetch.calls[0]).toBe(
      "https://adressevaelger.dk/husnumre/soeg?tekst=Vesterbrog&maksimum=5&kommunekode=0101%2C0147&medtagforeloebige=true&token=my-test-token",
    );
  });

  test("reads a search with no hits, which has no fund", async () => {
    const client = createClient({ fetch: staticFetch({ status: "ok", beskrivelse: "" }) });
    expect(await client.search("qqqzzzxxw")).toEqual([]);
  });

  test("skips the request when the cleaned text is empty", async () => {
    const fetch = staticFetch(EMPTY);
    const client = createClient({ fetch });
    expect(await client.search("  &<>  ")).toEqual([]);
    expect(fetch.calls).toHaveLength(0);
  });

  test("validates limit and municipality codes before sending", async () => {
    const client = createClient({ fetch: staticFetch(EMPTY) });
    await expect(client.search("a", { limit: 500 })).rejects.toThrow(RangeError);
    await expect(client.search("a", { municipalityCodes: ["abc"] })).rejects.toThrow(RangeError);
  });
});

describe("sanitizeQuery", () => {
  test("replaces characters KDS chokes on and collapses whitespace", () => {
    expect(sanitizeQuery("<b>Vesterbrog</b>")).toBe("b Vesterbrog b");
    expect(sanitizeQuery("Vesterbrog & co 100%")).toBe("Vesterbrog co 100");
    expect(sanitizeQuery("  Vesterbrogade   28,  st. 1 ")).toBe("Vesterbrogade 28, st. 1");
    expect(sanitizeQuery("Sankt Hans' Gade 1-3")).toBe("Sankt Hans' Gade 1-3");
  });

  test("caps the text at 73 characters", () => {
    expect(sanitizeQuery("a".repeat(100))).toHaveLength(73);
  });
});

describe("errors", () => {
  test("turns plain-text 400s into AdressevaelgerError with the token redacted", async () => {
    const client = createClient({ fetch: fixtureFetch("error-token"), token: "short" });
    const error = await client.search("Vesterbrog").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AdressevaelgerError);
    expect(error).toMatchObject({
      reason: "rejected",
      status: 400,
      message: "Ugyldigt token (short)",
      url: "https://adressevaelger.dk/adresser/soeg?tekst=Vesterbrog&token=***",
    });
  });

  test("reports KDS's message and status", async () => {
    const fetch = fixtureFetch("error-invalid-uuid");
    const client = createClient({ fetch });
    const error = await client.getAddress("not-a-uuid").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AdressevaelgerError);
    expect(error).toMatchObject({
      status: 400,
      message: "id skal være en gyldig uuid (not-a-uuid)",
      url: "https://adressevaelger.dk/adresser/not-a-uuid?token=***",
    });
  });

  test("returns null for an unknown id", async () => {
    const client = createClient({ fetch: fixtureFetch("error-not-found") });
    expect(await client.getAddress("00000000-0000-0000-0000-000000000000")).toBeNull();
  });

  test("treats a JSON status of fejl as an error", async () => {
    const client = createClient({
      fetch: staticFetch({ status: "fejl", beskrivelse: "Noget gik galt", fund: [] }),
    });
    await expect(client.search("Vesterbrog")).rejects.toMatchObject({
      reason: "rejected",
      message: "Noget gik galt",
      status: 200,
    });
  });

  test("reports a fetch that throws as a network error, and passes aborts through", async () => {
    const offline = async () => {
      throw new TypeError("Failed to fetch");
    };
    const client = createClient({ fetch: offline as unknown as typeof fetch });
    const error = await client.search("Vesterbrog").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AdressevaelgerError);
    expect(error).toMatchObject({ reason: "network", status: null, message: "Failed to fetch" });
    expect((error as Error).cause).toBeInstanceOf(TypeError);

    const controller = new AbortController();
    controller.abort();
    const aborted = createClient({ fetch: fixtureFetch("search-vesterbrog") });
    const abort = await aborted
      .search("Vesterbrog", { signal: controller.signal })
      .catch((e: unknown) => e);
    expect(isAbortError(abort)).toBe(true);
  });

  test("rejects a response it can't read instead of typing it wrong", async () => {
    const hit = { type: "adresse", id: "x", titel: "Vesterbrogade 28, st. 1, 1620 København V" };
    const client = createClient({ fetch: staticFetch({ status: "ok", fund: [hit] }) });
    const error = await client.search("Vesterbrog").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AdressevaelgerError);
    expect(error).toMatchObject({ reason: "invalid-response", status: 200 });
    expect((error as Error).message).toContain("fund[0].husnummerId isn't a string");

    const notJson = createClient({ fetch: staticFetch("<html>") });
    await expect(notJson.search("Vesterbrog")).rejects.toMatchObject({
      reason: "invalid-response",
    });
  });

  test("leaves out hit types it doesn't know", async () => {
    const hits = [{ type: "matrikel", titel: "1a Vesterbro" }];
    const client = createClient({ fetch: staticFetch({ status: "ok", fund: hits }) });
    expect(await client.search("Vesterbrog")).toEqual([]);
  });
});

describe("lookups", () => {
  test("normalizes an address", async () => {
    const client = createClient({ fetch: fixtureFetch("address") });
    const address = await client.getAddress("0a3f50a1-919f-32b8-e044-0003ba298018");
    expect(address).toMatchObject({
      type: "address",
      label: "Vesterbrogade 28, st. 1, 1620 København V",
      floor: "st",
      door: "1",
      statusCode: "3",
      accessAddressId: "0a3f507b-234e-32b8-e044-0003ba298018",
      houseNumber: "28",
      streetName: "Vesterbrogade",
      postal: { code: "1620", name: "København V" },
      municipalityCode: "0101",
      roadCode: "8204",
      streetId: "60c6e9dd-9655-4d19-8df8-648ad40c1baf",
      supplementaryTownName: null,
      position: { x: 723695.38, y: 6175405.25, crs: "EPSG:25832" },
    });
    expect(address?.raw.id_lokalid).toBe("0a3f50a1-919f-32b8-e044-0003ba298018");
  });

  test("returns [] when a multi-id lookup knows none of the ids", async () => {
    const client = createClient({ fetch: staticFetch("", 404) });
    expect(await client.getAddresses(["00000000-0000-0000-0000-000000000000"])).toEqual([]);
  });

  test("returns multi-id lookups in the requested order", async () => {
    const client = createClient({
      fetch: fixtureFetch("addresses-multi", "access-addresses-multi"),
    });
    const addresses = await client.getAddresses([
      "0a3f50a1-91a0-32b8-e044-0003ba298018",
      "0a3f50a1-919f-32b8-e044-0003ba298018",
    ]);
    expect(addresses.map((a) => a.label)).toEqual([
      "Vesterbrogade 28, st. 2, 1620 København V",
      "Vesterbrogade 28, st. 1, 1620 København V",
    ]);
    const accessAddresses = await client.getAccessAddresses([
      "0a3f507b-234e-32b8-e044-0003ba298018",
      "0a3f507b-2327-32b8-e044-0003ba298018",
    ]);
    expect(accessAddresses.map((a) => a.houseNumber)).toEqual(["28", "3"]);
  });

  test("lists the units of an access address", async () => {
    const client = createClient({ fetch: fixtureFetch("access-address", "access-address-units") });
    expect(await client.getAccessAddress("0a3f507b-234e-32b8-e044-0003ba298018")).toMatchObject({
      label: "Vesterbrogade 28, 1620 København V",
    });
    const units = await client.getAccessAddressUnits("0a3f507b-234e-32b8-e044-0003ba298018");
    expect(units).toHaveLength(14);
    expect(units.every((unit) => unit.houseNumber === "28")).toBe(true);
  });

  test("reads a street and its access addresses", async () => {
    const client = createClient({ fetch: fixtureFetch("street", "street-house-numbers") });
    expect(await client.getStreet("60c6e9dd-9655-4d19-8df8-648ad40c1baf")).toMatchObject({
      type: "street",
      label: "Vesterbrogade 1620 København V",
      postal: { code: "1620", name: "København V" },
      accessAddressCount: 343,
      geometry: { type: "MultiLineString", crs: "EPSG:25832" },
    });
    const accessAddresses = await client.getStreetAccessAddresses(
      "60c6e9dd-9655-4d19-8df8-648ad40c1baf",
    );
    expect(accessAddresses.map((a) => a.houseNumber)).toContain("29H");
  });
});
