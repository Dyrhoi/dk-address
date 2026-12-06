import { describe, expect, test } from "vitest";
import { createClient, type AddressSuggestion } from "@dk-address/client";
import { fixtureFetch, sleep, type FakeFetch } from "@repo/kds-fixtures";
import {
  addressFields,
  createAddressAutosuggest,
  type AddressFields,
  type Selection,
} from "../src/index.ts";

const delivery = addressFields()
  .field("line1", "street houseNumber")
  .field("floor", "floor")
  .field("door", "door")
  .field("postal", "postalCode city");

const simple = addressFields()
  .field("addressLine", "street houseNumber floor door")
  .field("postalCode", "postalCode")
  .field("city", "city");

const st1: AddressSuggestion = {
  type: "address",
  id: "0a3f50a1-919f-32b8-e044-0003ba298018",
  label: "Vesterbrogade 28, st. 1, 1620 København V",
  accessAddressId: "0a3f507b-234e-32b8-e044-0003ba298018",
};

const st1Fields = { line1: "Vesterbrogade 28", floor: "st", door: "1", postal: "1620 København V" };

async function waitFor(check: () => boolean, timeoutMs = 2000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error("waitFor timed out");
    await sleep(5);
  }
}

/** The text of every search the fetch was asked for. */
function searchedFor(fetch: FakeFetch): (string | null)[] {
  return fetch.calls
    .filter((url) => url.includes("/soeg"))
    .map((url) => new URL(url).searchParams.get("tekst"));
}

describe("createAddressAutosuggest with fields", () => {
  test("without fields, the state has none and never expands", async () => {
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("address") }),
    });
    await store.select(st1);
    expect(store.getState()).toMatchObject({ value: st1.label, fields: {}, expanded: false });
  });

  test("a pick fills the fields, and the input becomes the search field", async () => {
    const selections: Selection[] = [];
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("address") }),
      fields: delivery,
      searchField: "line1",
      onSelect: (selection) => selections.push(selection),
    });
    expect(store.getState()).toMatchObject({
      fields: { line1: "", floor: "", door: "", postal: "" },
      expanded: false,
    });

    const picking = store.select(st1);
    // The whole address shows until the details split it.
    expect(store.getState()).toMatchObject({ value: st1.label, expanded: false });
    await picking;

    expect(store.getState()).toMatchObject({
      value: "Vesterbrogade 28",
      caret: { position: 16 },
      fields: st1Fields,
      expanded: true,
      selection: { status: "success", details: { id: st1.id } },
    });
    expect(selections).toHaveLength(1);
  });

  test("without a searchField, the input keeps the whole address", async () => {
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("address") }),
      fields: delivery,
    });
    await store.select(st1);
    expect(store.getState()).toMatchObject({ value: st1.label, fields: st1Fields, expanded: true });
  });

  test("editing a field or the input clears the selection", async () => {
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("address") }),
      fields: delivery,
      searchField: "line1",
      debounceMs: 10_000,
    });
    await store.select(st1);

    store.setField("door", "1");
    expect(store.getState().selection?.status).toBe("success");
    store.setField("door", "2");
    expect(store.getState()).toMatchObject({
      fields: { ...st1Fields, door: "2" },
      selection: null,
    });

    await store.select(st1);
    expect(store.getState().selection?.status).toBe("success");
    store.setInput("Vesterbrogade 28A");
    expect(store.getState()).toMatchObject({
      fields: { ...st1Fields, line1: "Vesterbrogade 28A" },
      selection: null,
    });
    store.destroy();
  });

  test("setField on the search field types into the input", () => {
    const store = createAddressAutosuggest({
      fields: delivery,
      searchField: "line1",
      debounceMs: 10_000,
    });
    store.setField("line1", "Vesterbrogade");
    expect(store.getState()).toMatchObject({ value: "Vesterbrogade", open: true });
    expect(store.getState().fields.line1).toBe("Vesterbrogade");
    store.destroy();
  });

  test("a search after the split stays in the picked postal code until it's changed", async () => {
    const fetch = fixtureFetch("address", "search-vesterbrogade-28-st-2-1620");
    const store = createAddressAutosuggest<"address", AddressFields>({
      client: createClient({ fetch }),
      fields: simple,
      searchField: "addressLine",
      debounceMs: 0,
    });
    await store.select(st1);
    expect(store.getState().fields).toEqual({
      addressLine: "Vesterbrogade 28, st. 1",
      postalCode: "1620",
      city: "København V",
    });

    store.setInput("Vesterbrogade 28, st. 2");
    await waitFor(() => store.getState().status === "success");
    expect(searchedFor(fetch)).toEqual(["Vesterbrogade 28, st. 2, 1620"]);
    expect(store.getState().suggestions.map((s) => s.label)).toEqual([
      "Vesterbrogade 28, st. 2, 1620 København V",
    ]);

    // Once the postal code is someone else's, the search is the input's text alone.
    store.setField("postalCode", "8000");
    store.setInput("Vesterbrogade 28, st. 3");
    await waitFor(() => searchedFor(fetch).length === 2);
    expect(searchedFor(fetch).at(-1)).toBe("Vesterbrogade 28, st. 3");
  });

  test("editing the house number in the search field matches the street's house numbers by prefix", async () => {
    const fetch = fixtureFetch("address", "street-house-numbers", "search-vesterbrogade-2-1620");
    const store = createAddressAutosuggest<"address", AddressFields>({
      client: createClient({ fetch }),
      fields: delivery,
      searchField: "line1",
      debounceMs: 0,
    });
    await store.select(st1);
    expect(store.getState().value).toBe("Vesterbrogade 28");

    store.setInput("Vesterbrogade 2");
    expect(store.getState().slot).toMatchObject({ kind: "houseNumber", text: "2" });
    await waitFor(
      () => store.getState().status === "success" && store.getState().suggestions.length === 34,
    );
    expect(searchedFor(fetch)).toEqual(["Vesterbrogade 2, 1620"]);
  });

  test("long text makes room for the picked postal code in KDS's 73 characters", async () => {
    const fetch = fixtureFetch("address");
    const store = createAddressAutosuggest<"address", AddressFields>({
      client: createClient({ fetch }),
      fields: simple,
      searchField: "addressLine",
      debounceMs: 0,
    });
    await store.select(st1);
    store.setInput("Vesterbrogade 28, st. 1, bag ved gården til venstre for cykelskuret i porten");
    await waitFor(() => searchedFor(fetch).length === 1);
    expect(searchedFor(fetch)).toEqual([
      "Vesterbrogade 28, st. 1, bag ved gården til venstre for cykelskuret, 1620",
    ]);
  });

  test("a failed search shows the fields with what was typed", async () => {
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("error-token") }),
      fields: delivery,
      searchField: "line1",
      debounceMs: 0,
    });
    store.setInput("Vesterbrog");
    await waitFor(() => store.getState().status === "error");
    expect(store.getState()).toMatchObject({
      expanded: true,
      fields: { line1: "Vesterbrog", floor: "", door: "", postal: "" },
    });
  });

  test("a pick whose address is gone shows the fields so the address can be typed", async () => {
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("error-not-found") }),
      fields: delivery,
      searchField: "line1",
    });
    await store.select({ ...st1, id: "00000000-0000-0000-0000-000000000000" });
    expect(store.getState()).toMatchObject({
      selection: { status: "error", error: { reason: "not-found" } },
      expanded: true,
      fields: { line1: st1.label, floor: "", door: "", postal: "" },
    });
  });

  test("a prefill that fails or finds nothing shows the fields so the address can be typed", async () => {
    const offline = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch() }),
      fields: delivery,
      searchField: "line1",
    });
    expect(await offline.selectById(st1.id)).toMatchObject({
      status: "error",
      error: { reason: "network" },
    });
    expect(offline.getState()).toMatchObject({ status: "error", expanded: true });

    const unknown = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("error-not-found") }),
      fields: delivery,
      searchField: "line1",
    });
    expect(await unknown.selectById("00000000-0000-0000-0000-000000000000")).toMatchObject({
      status: "error",
      error: { reason: "not-found" },
    });
    expect(unknown.getState()).toMatchObject({
      expanded: true,
      fields: { line1: "", floor: "", door: "", postal: "" },
    });
  });

  test("expand shows the fields, and clear empties and hides them", async () => {
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("address") }),
      fields: delivery,
      searchField: "line1",
    });
    store.expand();
    expect(store.getState().expanded).toBe(true);

    await store.select(st1);
    store.clear();
    expect(store.getState()).toMatchObject({
      value: "",
      selection: null,
      expanded: false,
      fields: { line1: "", floor: "", door: "", postal: "" },
    });
  });

  test("prefilling from an id fills the fields", async () => {
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("address") }),
      fields: delivery,
      searchField: "line1",
    });
    await store.selectById(st1.id);
    expect(store.getState()).toMatchObject({
      value: "Vesterbrogade 28",
      fields: st1Fields,
      expanded: true,
    });
  });

  test("an equal definition changes nothing; another splits the picked address again", async () => {
    const store = createAddressAutosuggest<"address", AddressFields>({
      client: createClient({ fetch: fixtureFetch("address") }),
      fields: delivery,
      searchField: "line1",
    });
    await store.select(st1);
    const before = store.getState();

    store.setOptions({
      fields: addressFields()
        .field("line1", "street houseNumber")
        .field("floor", "floor")
        .field("door", "door")
        .field("postal", "postalCode city"),
    });
    expect(store.getState()).toBe(before);

    store.setOptions({ fields: simple, searchField: "addressLine" });
    expect(store.getState()).toMatchObject({
      value: "Vesterbrogade 28, st. 1",
      fields: { addressLine: "Vesterbrogade 28, st. 1", postalCode: "1620", city: "København V" },
      selection: { status: "success" },
    });
  });
});
