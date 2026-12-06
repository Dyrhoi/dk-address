import { describe, expect, test } from "vitest";
import {
  createClient,
  type AccessAddressSuggestion,
  type Place,
  type AddressClient,
  type AddressSuggestion,
  type MunicipalityCode,
  type SearchKind,
  type StreetSuggestion,
  type Suggestion,
} from "@dk-address/client";
import { fixtureFetch, sleep, type FakeFetch, type FixtureName } from "@repo/kds-fixtures";
import { matchHouseNumbers, mergeSuggestions } from "../src/house-numbers.ts";
import { createAddressAutosuggest, type Selection } from "../src/index.ts";
import { pickedHouseNumber, planSelection } from "../src/refine.ts";
import { readSlot } from "../src/slot.ts";

const vesterbrogade: StreetSuggestion = {
  type: "street",
  id: "60c6e9dd-9655-4d19-8df8-648ad40c1baf",
  label: "Vesterbrogade 1620 København V",
  streetName: "Vesterbrogade",
  postal: { code: "1620", name: "København V" },
  accessAddressCount: 343,
};

const vesterbrogade28: AccessAddressSuggestion = {
  type: "accessAddress",
  id: "0a3f507b-234e-32b8-e044-0003ba298018",
  label: "Vesterbrogade 28, 1620 København V",
  streetName: "Vesterbrogade",
  houseNumber: "28",
};

const st1: AddressSuggestion = {
  type: "address",
  id: "0a3f50a1-919f-32b8-e044-0003ba298018",
  label: "Vesterbrogade 28, st. 1, 1620 København V",
  accessAddressId: "0a3f507b-234e-32b8-e044-0003ba298018",
};

/** Holds every request until `release()`, like a slow network. Aborting one rejects it. */
function held(fetch: FakeFetch) {
  let released = false;
  const waiting: (() => void)[] = [];
  const slow = (input: string | URL | Request, init?: RequestInit) => {
    if (released) return fetch(input, init);
    return new Promise<Response>((resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      waiting.push(() => void fetch(input, init).then(resolve, reject));
    });
  };
  return {
    fetch: slow as typeof globalThis.fetch,
    release() {
      released = true;
      for (const answer of waiting.splice(0)) answer();
    },
  };
}

async function waitFor(check: () => boolean, timeoutMs = 2000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error("waitFor timed out");
    await sleep(5);
  }
}

/** Shows where the caret is with a `|`. */
function withCaret(value: string, caret: number): string {
  return `${value.slice(0, caret)}|${value.slice(caret)}`;
}

describe("planSelection", () => {
  const cases: [string, Suggestion, "address" | "accessAddress", "refine" | "complete", string][] =
    [
      [
        "street name",
        { type: "streetName", label: "Lærkesti", streetName: "Lærkesti" },
        "address",
        "refine",
        "Lærkesti |",
      ],
      [
        "street name + number",
        {
          type: "streetNameNumber",
          label: "Christian 10 Gade 8",
          streetName: "Christian 10 Gade",
          houseNumber: "8",
        },
        "address",
        "refine",
        "Christian 10 Gade 8|",
      ],
      ["street", vesterbrogade, "address", "refine", "Vesterbrogade |, 1620 København V"],
      [
        "street (access address search)",
        vesterbrogade,
        "accessAddress",
        "refine",
        "Vesterbrogade |, 1620 København V",
      ],
      [
        "access address",
        vesterbrogade28,
        "address",
        "refine",
        "Vesterbrogade 28, |, 1620 København V",
      ],
      [
        "access address with supplementary town name",
        { ...vesterbrogade28, label: "Vesterbrogade 2, Humlum, 7600 Struer", houseNumber: "2" },
        "address",
        "refine",
        "Vesterbrogade 2, |, Humlum, 7600 Struer",
      ],
      [
        "access address whose label has an unexpected shape",
        { ...vesterbrogade28, label: "Vesterbrogade 28 1620 København V" },
        "address",
        "refine",
        "Vesterbrogade 28 1620 København V|",
      ],
      [
        "access address (access address search)",
        vesterbrogade28,
        "accessAddress",
        "complete",
        "Vesterbrogade 28, 1620 København V|",
      ],
      [
        "address",
        {
          type: "address",
          id: "0a3f50a1-919f-32b8-e044-0003ba298018",
          label: "Vesterbrogade 28, st. 1, 1620 København V",
          accessAddressId: vesterbrogade28.id,
        },
        "address",
        "complete",
        "Vesterbrogade 28, st. 1, 1620 København V|",
      ],
    ];

  test.each(cases)("%s", (_name, suggestion, kind, action, expected) => {
    const plan = planSelection(suggestion, kind);
    expect(plan.action).toBe(action);
    expect(withCaret(plan.value, plan.caret)).toBe(expected);
  });

  test("leaves a house-number slot tied to the street after a street pick", () => {
    const plan = planSelection(vesterbrogade, "address");
    expect(plan.action === "refine" && plan.template).toEqual({
      before: "Vesterbrogade ",
      after: ", 1620 København V",
      kind: "houseNumber",
      streetId: vesterbrogade.id,
    });
  });
});

describe("readSlot", () => {
  const template = {
    before: "Vesterbrogade ",
    after: ", 1620 København V",
    kind: "houseNumber" as const,
  };

  test("reads what is typed into the gap", () => {
    expect(readSlot("Vesterbrogade , 1620 København V", template)).toMatchObject({
      start: 14,
      end: 14,
      text: "",
    });
    expect(readSlot("Vesterbrogade 28, 1620 København V", template)).toMatchObject({
      start: 14,
      end: 16,
      text: "28",
    });
  });

  test("is gone once the user edits outside the gap", () => {
    expect(readSlot("Vesterbrogade 28, 1620 København", template)).toBeNull();
    expect(readSlot("Vesterbro 28, 1620 København V", template)).toBeNull();
  });
});

describe("pickedHouseNumber", () => {
  const place: Place = {
    streetName: "Vesterbrogade",
    houseNumber: "28",
    supplementaryTownName: null,
    postal: { code: "1620", name: "København V" },
    municipalityCode: "0101",
    roadCode: "8040",
    streetId: vesterbrogade.id,
    namedRoadId: null,
    position: null,
  };

  test("leaves a house-number gap around the picked number, tied to its street", () => {
    const template = pickedHouseNumber(st1.label, place)!;
    expect(template).toEqual({
      before: "Vesterbrogade ",
      after: ", st. 1, 1620 København V",
      kind: "houseNumber",
      streetId: vesterbrogade.id,
    });
    expect(readSlot("Vesterbrogade 2, st. 1, 1620 København V", template)).toMatchObject({
      text: "2",
    });
    // A search field holding only the street and house number.
    expect(pickedHouseNumber("Vesterbrogade 28", place)).toMatchObject({ after: "" });
  });

  test("leaves none when the text doesn't start with the street and house number", () => {
    expect(pickedHouseNumber("Vesterbrogade", place)).toBeNull();
    expect(pickedHouseNumber("Vesterbrogade 28A, 1620 København V", place)).toBeNull();
    expect(pickedHouseNumber(st1.label, { ...place, streetId: null })).toBeNull();
  });
});

describe("house-number prefix", () => {
  test("matches the street's house numbers by prefix in natural order", async () => {
    const client = createClient({ fetch: fixtureFetch("street-house-numbers") });
    const accessAddresses = await client.getStreetAccessAddresses(vesterbrogade.id);
    const matches = matchHouseNumbers(accessAddresses, "2").map((s) => s.houseNumber);
    expect(matches.slice(0, 13)).toEqual([
      "2A",
      "2B",
      "2D",
      "2R",
      "2S",
      "2T",
      "2U",
      "2V",
      "2X",
      "2Y",
      "2Z",
      "20",
      "20A",
    ]);
    expect(matches.at(-1)).toBe("29H");
    expect(matches).toHaveLength(34);
    expect(matchHouseNumbers(accessAddresses, "29a").map((s) => s.houseNumber)).toEqual(["29A"]);
    expect(matchHouseNumbers(accessAddresses, "")).toEqual([]);
  });

  test("drops prefix matches the server already returned", () => {
    const server: Suggestion[] = [
      {
        type: "address",
        id: "a1",
        label: "Vesterbrogade 28, 1620 København V",
        accessAddressId: vesterbrogade28.id,
      },
    ];
    const local: Suggestion[] = [
      vesterbrogade28,
      { ...vesterbrogade28, id: "other", houseNumber: "28A" },
    ];
    expect(mergeSuggestions(server, local, 100).map((s) => ("id" in s ? s.id : s.label))).toEqual([
      "a1",
      "other",
    ]);
    expect(mergeSuggestions(server, local, 1)).toHaveLength(1);
  });
});

describe("createAddressAutosuggest", () => {
  const flowFixtures: FixtureName[] = [
    "search-vesterbrog",
    "search-vesterbrogade-street",
    "street-house-numbers",
    "search-vesterbrogade-2",
    "search-vesterbrogade-28",
    "search-vesterbrogade-28-units",
    "search-vesterbrogade-28-st",
    "address",
  ];

  test("walks from a street to a full address with the caret in the gap", async () => {
    const fetch = fixtureFetch(...flowFixtures);
    const selections: Selection[] = [];
    const store = createAddressAutosuggest({
      client: createClient({ fetch }),
      debounceMs: 0,
      onSelect: (selection) => selections.push(selection),
    });
    const state = () => store.getState();

    store.setInput("Vesterbrog");
    await waitFor(() => state().status === "success");
    expect(state().open).toBe(true);
    const street = state().suggestions[0]!;
    expect(street.type).toBe("street");

    await store.select(street);
    expect(withCaret(state().value, state().caret!.position)).toBe(
      "Vesterbrogade |, 1620 København V",
    );
    expect(state().slot).toMatchObject({ kind: "houseNumber", text: "" });
    await waitFor(() => state().status === "success" && state().suggestions.length === 100);

    // KDS finds nothing for "2", but the street's house numbers do.
    store.setInput("Vesterbrogade 2, 1620 København V");
    expect(state().slot).toMatchObject({ kind: "houseNumber", text: "2" });
    await waitFor(() => state().status === "success");
    const local = state().suggestions;
    expect(local[0]).toMatchObject({ type: "accessAddress", houseNumber: "2A" });
    expect(local.map((s) => s.type === "accessAddress" && s.houseNumber)).toContain("28");

    store.setInput("Vesterbrogade 28, 1620 København V");
    await waitFor(() => state().status === "success" && state().suggestions.length === 14);
    expect(state().suggestions.every((s) => s.type === "address")).toBe(true);

    const accessAddress28 = local.find(
      (s) => s.type === "accessAddress" && s.houseNumber === "28",
    )!;
    await store.select(accessAddress28);
    expect(withCaret(state().value, state().caret!.position)).toBe(
      "Vesterbrogade 28, |, 1620 København V",
    );
    expect(state().slot).toMatchObject({ kind: "unit", text: "" });
    await waitFor(() => state().status === "success" && state().suggestions.length === 14);

    store.setInput("Vesterbrogade 28, st, 1620 København V");
    await waitFor(() => state().status === "success" && state().suggestions.length === 5);
    const unit = state().suggestions.find(
      (s) => s.label === "Vesterbrogade 28, st. 1, 1620 København V",
    )!;

    await store.select(unit);
    expect(state()).toMatchObject({
      value: "Vesterbrogade 28, st. 1, 1620 København V",
      open: false,
      selection: { status: "success", suggestion: { id: "0a3f50a1-919f-32b8-e044-0003ba298018" } },
    });
    expect(state().selection?.details).toMatchObject({ type: "address", floor: "st", door: "1" });
    expect(selections).toHaveLength(1);
    expect(fetch.calls.filter((url) => url.includes("/navngivenvejpostnumre/"))).toHaveLength(1);
  });

  test.each(["pick", "prefill"] as const)(
    "editing the house number after a %s matches the street's house numbers by prefix again",
    async (how) => {
      const fetch = fixtureFetch("address", "street-house-numbers", "search-vesterbrogade-2-st-1");
      const store = createAddressAutosuggest({ client: createClient({ fetch }), debounceMs: 0 });
      const state = () => store.getState();
      if (how === "pick") await store.select(st1);
      else await store.selectById(st1.id);
      expect(state()).toMatchObject({ value: st1.label, selection: { status: "success" } });

      // KDS finds nothing for "2": the street has 2A to 2Z and 20 to 29H, but no plain 2.
      store.setInput("Vesterbrogade 2, st. 1, 1620 København V");
      expect(state()).toMatchObject({ selection: null, slot: { kind: "houseNumber", text: "2" } });
      await waitFor(() => state().status === "success" && state().suggestions.length === 34);
      expect(state().suggestions[0]).toMatchObject({ type: "accessAddress", houseNumber: "2A" });
      expect(fetch.calls.filter((url) => url.includes("/navngivenvejpostnumre/"))).toHaveLength(1);
    },
  );

  test("finishes on a house number when searching access addresses", async () => {
    const fetch = fixtureFetch("access-address");
    const store = createAddressAutosuggest({
      client: createClient({ fetch }),
      kind: "accessAddress",
    });
    await store.select(vesterbrogade28);
    expect(store.getState().selection).toMatchObject({
      status: "success",
      details: { type: "accessAddress", houseNumber: "28" },
    });
    expect(store.getState().open).toBe(false);
  });

  test("ignores a response that arrives after a newer one", async () => {
    const pending = new Map<string, (results: Suggestion[]) => void>();
    const client = {
      search: (text: string) => new Promise<Suggestion[]>((resolve) => pending.set(text, resolve)),
    } as unknown as AddressClient;
    const store = createAddressAutosuggest({ client, debounceMs: 0 });
    const label = (text: string): Suggestion[] => [
      { type: "streetName", label: text, streetName: text },
    ];

    store.setInput("Vester");
    store.setInput("Vesterbro");
    pending.get("Vesterbro")!(label("new"));
    await waitFor(() => store.getState().status === "success");
    pending.get("Vester")!(label("old"));
    await sleep(10);
    expect(store.getState().suggestions.map((s) => s.label)).toEqual(["new"]);
  });

  test("debounces typing", async () => {
    const searched: string[] = [];
    const client = {
      search: async (text: string) => {
        searched.push(text);
        return [];
      },
    } as unknown as AddressClient;
    const store = createAddressAutosuggest({ client, debounceMs: 30 });
    store.setInput("V");
    store.setInput("Ve");
    store.setInput("Ves");
    await sleep(60);
    expect(searched).toEqual(["Ves"]);
  });

  test("closes and clears when the input empties", async () => {
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("search-vesterbrog") }),
      debounceMs: 0,
    });
    store.setInput("Vesterbrog");
    await waitFor(() => store.getState().suggestions.length > 0);
    store.setInput("");
    expect(store.getState()).toMatchObject({ open: false, suggestions: [], status: "idle" });
  });

  test("searches again when the kind changes", async () => {
    const fetch = fixtureFetch("search-vesterbrogade-street", "search-access-vesterbrogade-street");
    // A kind that changes at runtime is typed as either.
    const store = createAddressAutosuggest<SearchKind>({
      client: createClient({ fetch }),
      debounceMs: 0,
    });
    store.setInput("Vesterbrogade , 1620 København V");
    await waitFor(() => store.getState().status === "success");
    const address = store.getState().suggestions.find((s) => s.type === "address")!;
    store.setOptions({ kind: "accessAddress" });
    await waitFor(() => fetch.calls.some((url) => url.includes("/husnumre/soeg")));
    await waitFor(() => store.getState().status === "success");
    expect(store.getState().suggestions.every((s) => s.type === "accessAddress")).toBe(true);

    // A full address left from the address search can't finish an access address search.
    await store.select(address);
    expect(store.getState().selection).toBeNull();
  });

  test("prefills from an id", async () => {
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("address") }),
    });
    const result = await store.selectById("0a3f50a1-919f-32b8-e044-0003ba298018");
    expect(result).toMatchObject({
      status: "success",
      selection: {
        status: "success",
        suggestion: { type: "address", accessAddressId: "0a3f507b-234e-32b8-e044-0003ba298018" },
        details: { label: "Vesterbrogade 28, st. 1, 1620 København V" },
      },
    });
    expect(store.getState().value).toBe("Vesterbrogade 28, st. 1, 1620 København V");
  });

  test("a pick whose address is gone, or whose lookup fails, says so", async () => {
    const notFound = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("error-not-found") }),
    });
    await notFound.select({ ...st1, id: "00000000-0000-0000-0000-000000000000" });
    expect(notFound.getState().selection).toMatchObject({
      status: "error",
      details: null,
      error: { name: "AddressClientError", reason: "not-found", status: 404 },
    });

    const offline = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch() }),
    });
    await offline.select(st1);
    expect(offline.getState().selection).toMatchObject({
      status: "error",
      error: { reason: "network", status: null },
    });
  });

  test("a failed search reports a request error", async () => {
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("error-token") }),
      debounceMs: 0,
    });
    store.setInput("Vesterbrog");
    await waitFor(() => store.getState().status === "error");
    const state = store.getState();
    expect(state.status === "error" && state.error).toMatchObject({
      reason: "rejected",
      status: 400,
    });
  });

  test("throws for options KDS wouldn't take when they're set, not on the next search", () => {
    expect(() => createAddressAutosuggest({ limit: 0 })).toThrow(RangeError);
    const unpadded = ["101"] as unknown as MunicipalityCode[];
    expect(() => createAddressAutosuggest({ municipalityCodes: unpadded })).toThrow(RangeError);
    const store = createAddressAutosuggest();
    expect(() => store.setOptions({ limit: 201 })).toThrow(RangeError);
  });

  test("clear resets everything and moves the caret to the start", async () => {
    const store = createAddressAutosuggest({
      client: createClient({ fetch: fixtureFetch("access-address") }),
      kind: "accessAddress",
    });
    await store.select(vesterbrogade28);
    expect(store.getState().selection?.status).toBe("success");
    store.clear();
    expect(store.getState()).toMatchObject({
      value: "",
      selection: null,
      open: false,
      caret: { position: 0 },
    });
  });

  describe("a search or lookup cut short", () => {
    test("a final pick settles a search that's still out, and keeps the list to reopen", async () => {
      const answers: ((results: Suggestion[]) => void)[] = [];
      const client: AddressClient = {
        ...createClient({ fetch: fixtureFetch("address") }),
        search: () => new Promise<Suggestion[]>((resolve) => answers.push(resolve)),
      };
      const store = createAddressAutosuggest({ client, debounceMs: 0 });
      store.setInput("Vesterbrogade 28");
      answers[0]!([st1]);
      await waitFor(() => store.getState().status === "success");
      store.setInput("Vesterbrogade 28, st");
      expect(store.getState().status).toBe("loading");

      await store.select(st1);
      answers[1]!([]);
      await sleep(10);
      expect(store.getState()).toMatchObject({
        status: "success",
        suggestions: [st1],
        open: false,
      });
    });

    test("a prefill ends the search and closes the list, even when the id is unknown", async () => {
      const fetch = fixtureFetch("search-vesterbrog", "error-not-found");
      const store = createAddressAutosuggest({ client: createClient({ fetch }), debounceMs: 30 });
      store.setInput("Vesterbrog");
      await waitFor(() => store.getState().status === "success");
      // This one's search is still waiting for the debounce.
      store.setInput("Vesterbrogade 28, st");

      expect(await store.selectById("00000000-0000-0000-0000-000000000000")).toMatchObject({
        status: "error",
        selection: null,
        error: { reason: "not-found" },
      });
      await sleep(60);
      expect(store.getState()).toMatchObject({
        value: "Vesterbrogade 28, st",
        status: "idle",
        suggestions: [],
        open: false,
      });
      expect(fetch.calls.filter((url) => url.includes("/soeg"))).toHaveLength(1);
    });

    test("a stored id that isn't a UUID is not found, without a request", async () => {
      const fetch = fixtureFetch();
      const store = createAddressAutosuggest({ client: createClient({ fetch }) });
      expect(await store.selectById("Vesterbrogade 28")).toMatchObject({
        status: "error",
        error: { reason: "not-found", status: null },
      });
      expect(fetch.calls).toEqual([]);
    });

    test("a prefill replaces a pick whose details are still loading", async () => {
      const kds = held(fixtureFetch());
      const store = createAddressAutosuggest({ client: createClient({ fetch: kds.fetch }) });
      const pick = store.select(st1);
      const prefill = store.selectById(st1.id);
      expect(store.getState().selection).toBeNull();

      // KDS can't be reached, so the prefill fails too.
      kds.release();
      const [, result] = await Promise.all([pick, prefill]);
      expect(result).toMatchObject({ status: "error", error: { reason: "network" } });
      expect(store.getState()).toMatchObject({ status: "error", selection: null });
    });

    test("destroy settles a search and a pick that are still out", async () => {
      const kds = held(fixtureFetch());
      const store = createAddressAutosuggest({
        client: createClient({ fetch: kds.fetch }),
        debounceMs: 0,
      });
      store.setInput("Vesterbrog");
      store.destroy();
      expect(store.getState()).toMatchObject({ status: "idle", open: false });

      const pick = store.select(st1);
      store.destroy();
      await pick;
      expect(store.getState().selection).toBeNull();
    });
  });
});
