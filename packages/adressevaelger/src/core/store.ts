import { createClient, type AdressevaelgerClient } from "../client/client.ts";
import { isAbortError } from "../client/errors.ts";
import { sanitizeQuery } from "../client/query.ts";
import type {
  AccessAddress,
  AccessAddressSuggestion,
  Address,
  AddressSuggestion,
  SearchKind,
  Suggestion,
} from "../client/types.ts";
import { matchHouseNumbers, mergeSuggestions } from "./house-numbers.ts";
import { planSelection, type SlotTemplate } from "./refine.ts";
import { readSlot, type Slot } from "./slot.ts";

export type AutosuggestStatus = "idle" | "loading" | "success" | "error";

/** The suggestion types that finish a search. */
export type SelectedSuggestion = AddressSuggestion | AccessAddressSuggestion;
export type SelectedDetails = Address | AccessAddress;

export interface Selection {
  suggestion: SelectedSuggestion;
  /** `loading` while details are fetched. Always `success` when `fetchDetails` is off. */
  status: "loading" | "success" | "error";
  details: SelectedDetails | null;
  error: unknown;
}

/** Where the input's caret should go. `revision` changes every time the store moves it. */
export interface Caret {
  position: number;
  revision: number;
}

export interface AutosuggestState {
  value: string;
  /** Set when the store wants the caret moved (after a pick). `null` while the user types. */
  caret: Caret | null;
  /** The gap a refinement left, while the user is filling it. */
  slot: Slot | null;
  suggestions: readonly Suggestion[];
  status: AutosuggestStatus;
  error: unknown;
  /** Whether the suggestion list should show. Bindings also hide it when it is empty. */
  open: boolean;
  selection: Selection | null;
}

export interface AutosuggestOptions {
  /** Defaults to `createClient()`. */
  client?: AdressevaelgerClient;
  /** Defaults to `"address"`. */
  kind?: SearchKind;
  /** Delay before searching while typing. Defaults to 100. Picks search immediately. */
  debounceMs?: number;
  /** 1 to 200. Defaults to KDS's 100. */
  limit?: number;
  municipalityCodes?: readonly (string | number)[];
  includeProvisional?: boolean;
  /**
   * Fetch the street's house numbers after a street is picked and match them by prefix
   * (KDS itself only matches whole house numbers). About 20 KB gzipped per street. Defaults to true.
   */
  houseNumberPrefix?: boolean;
  /** Look up the full address after a final pick. Defaults to true. */
  fetchDetails?: boolean;
  /** Called after a final pick, once details are loaded (or straight away without `fetchDetails`). */
  onSelect?: (selection: Selection) => void;
}

export interface AddressAutosuggest {
  getState(): AutosuggestState;
  subscribe(listener: () => void): () => void;
  /** Call on every input change. */
  setInput(value: string): void;
  /** Pick a suggestion: refines the text or finishes the search depending on its type. */
  select(suggestion: Suggestion): Promise<void>;
  /** Prefill from a stored id (an address id, or an access address id when `kind` is `accessAddress`). */
  selectById(id: string): Promise<Selection | null>;
  setOpen(open: boolean): void;
  /** Change options. Changing `kind`, `limit`, `municipalityCodes` or `includeProvisional` searches again. */
  setOptions(options: AutosuggestOptions): void;
  clear(): void;
  /** Cancel pending timers and requests. The store stays usable afterwards. */
  destroy(): void;
}

const DEFAULT_LIMIT = 100;

const initialState: AutosuggestState = {
  value: "",
  caret: null,
  slot: null,
  suggestions: [],
  status: "idle",
  error: null,
  open: false,
  selection: null,
};

export function createAddressAutosuggest(
  initialOptions: AutosuggestOptions = {},
): AddressAutosuggest {
  let rawOptions = initialOptions;
  let defaultClient: AdressevaelgerClient | undefined;
  const client = () => rawOptions.client ?? (defaultClient ??= createClient());
  const kind = () => rawOptions.kind ?? "address";

  let state = initialState;
  const listeners = new Set<() => void>();

  let template: SlotTemplate | null = null;
  let serverResults: readonly Suggestion[] = [];
  let serverResultsFor: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let searchController: AbortController | undefined;
  let detailsController: AbortController | undefined;
  let searchSequence = 0;
  let caretRevision = 0;
  const streets = new Map<string, readonly AccessAddress[] | "loading">();

  function setState(patch: Partial<AutosuggestState>): void {
    state = { ...state, ...patch };
    for (const listener of listeners) listener();
  }

  function moveCaret(position: number): Caret {
    caretRevision += 1;
    return { position, revision: caretRevision };
  }

  function localMatches(slot: Slot | null): Suggestion[] {
    if (
      rawOptions.houseNumberPrefix === false ||
      slot?.kind !== "houseNumber" ||
      !template?.streetId
    ) {
      return [];
    }
    const accessAddresses = streets.get(template.streetId);
    return Array.isArray(accessAddresses) ? matchHouseNumbers(accessAddresses, slot.text) : [];
  }

  function currentSuggestions(): Suggestion[] {
    const server = serverResultsFor === state.value ? serverResults : [];
    return mergeSuggestions(server, localMatches(state.slot), rawOptions.limit ?? DEFAULT_LIMIT);
  }

  function prefetchStreet(streetId: string): void {
    if (streets.has(streetId)) return;
    streets.set(streetId, "loading");
    client()
      .getStreetAccessAddresses(streetId)
      .then(
        (accessAddresses) => {
          streets.set(streetId, accessAddresses);
          if (template?.streetId === streetId && state.slot?.kind === "houseNumber") {
            setState({ suggestions: currentSuggestions() });
          }
        },
        () => {
          // Prefix matching is a bonus; without it the server's exact matches still show.
          streets.delete(streetId);
        },
      );
  }

  function cancelSearch(): void {
    clearTimeout(timer);
    timer = undefined;
    searchController?.abort();
    searchController = undefined;
    searchSequence += 1;
  }

  function scheduleSearch(immediate: boolean): void {
    clearTimeout(timer);
    timer = undefined;
    const value = state.value;
    if (!sanitizeQuery(value)) {
      cancelSearch();
      serverResults = [];
      serverResultsFor = value;
      setState({ suggestions: [], status: "idle", error: null, open: false });
      return;
    }
    const debounceMs = rawOptions.debounceMs ?? 100;
    if (immediate || debounceMs <= 0) {
      void runSearch(value);
    } else {
      timer = setTimeout(() => void runSearch(value), debounceMs);
    }
  }

  async function runSearch(value: string): Promise<void> {
    timer = undefined;
    searchController?.abort();
    const controller = new AbortController();
    searchController = controller;
    searchSequence += 1;
    const sequence = searchSequence;
    setState({ status: "loading", error: null });
    try {
      const results = await client().search(value, {
        kind: kind(),
        limit: rawOptions.limit,
        municipalityCodes: rawOptions.municipalityCodes,
        includeProvisional: rawOptions.includeProvisional,
        signal: controller.signal,
      });
      if (sequence !== searchSequence || value !== state.value) return;
      serverResults = results;
      serverResultsFor = value;
      setState({ status: "success", suggestions: currentSuggestions() });
    } catch (error) {
      if (sequence !== searchSequence || isAbortError(error) || value !== state.value) return;
      serverResults = [];
      serverResultsFor = value;
      setState({ status: "error", error, suggestions: currentSuggestions() });
    } finally {
      if (searchController === controller) searchController = undefined;
    }
  }

  async function loadDetails(suggestion: SelectedSuggestion): Promise<void> {
    detailsController?.abort();
    const controller = new AbortController();
    detailsController = controller;
    const isCurrent = () =>
      !controller.signal.aborted && state.selection?.suggestion === suggestion;
    try {
      const details =
        suggestion.type === "address"
          ? await client().getAddress(suggestion.id, { signal: controller.signal })
          : await client().getAccessAddress(suggestion.id, { signal: controller.signal });
      if (!isCurrent()) return;
      if (!details) {
        setState({
          selection: {
            suggestion,
            status: "error",
            details: null,
            error: new Error(`KDS has no ${suggestion.type} with id ${suggestion.id}`),
          },
        });
        return;
      }
      const selection: Selection = { suggestion, status: "success", details, error: null };
      setState({ selection });
      rawOptions.onSelect?.(selection);
    } catch (error) {
      if (!isCurrent() || isAbortError(error)) return;
      setState({ selection: { suggestion, status: "error", details: null, error } });
    }
  }

  const store: AddressAutosuggest = {
    getState: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    setInput(value) {
      if (value === state.value) return;
      let slot: Slot | null = null;
      if (template) {
        slot = readSlot(value, template);
        if (!slot) template = null;
      }
      const selection = state.selection?.suggestion.label === value ? state.selection : null;
      if (!selection) detailsController?.abort();
      setState({ value, caret: null, slot, selection, open: sanitizeQuery(value) !== "" });
      // Show prefix matches straight away instead of waiting for the debounced search.
      const local = localMatches(slot);
      if (local.length > 0) setState({ suggestions: currentSuggestions() });
      scheduleSearch(false);
    },

    async select(suggestion) {
      const plan = planSelection(suggestion, kind());
      if (plan.action === "refine") {
        template = plan.template;
        if (template?.streetId && rawOptions.houseNumberPrefix !== false)
          prefetchStreet(template.streetId);
        detailsController?.abort();
        setState({
          value: plan.value,
          caret: moveCaret(plan.caret),
          slot: template ? readSlot(plan.value, template) : null,
          selection: null,
          open: true,
        });
        scheduleSearch(true);
        return;
      }
      if (suggestion.type !== "address" && suggestion.type !== "accessAddress") return;
      cancelSearch();
      template = null;
      const fetchDetails = rawOptions.fetchDetails !== false;
      const selection: Selection = {
        suggestion,
        status: fetchDetails ? "loading" : "success",
        details: null,
        error: null,
      };
      setState({
        value: plan.value,
        caret: moveCaret(plan.caret),
        slot: null,
        open: false,
        selection,
      });
      if (fetchDetails) {
        await loadDetails(suggestion);
      } else {
        rawOptions.onSelect?.(selection);
      }
    },

    async selectById(id) {
      cancelSearch();
      template = null;
      detailsController?.abort();
      const controller = new AbortController();
      detailsController = controller;
      const signal = controller.signal;
      try {
        const details =
          kind() === "address"
            ? await client().getAddress(id, { signal })
            : await client().getAccessAddress(id, { signal });
        if (signal.aborted || !details) return null;
        const suggestion: SelectedSuggestion =
          details.type === "address"
            ? {
                type: "address",
                id: details.id,
                label: details.label,
                accessAddressId: details.accessAddress.id,
              }
            : {
                type: "accessAddress",
                id: details.id,
                label: details.label,
                streetName: details.streetName,
                houseNumber: details.houseNumber,
              };
        const selection: Selection = { suggestion, status: "success", details, error: null };
        serverResults = [];
        serverResultsFor = null;
        setState({
          value: details.label,
          caret: moveCaret(details.label.length),
          slot: null,
          suggestions: [],
          status: "idle",
          error: null,
          open: false,
          selection,
        });
        rawOptions.onSelect?.(selection);
        return selection;
      } catch (error) {
        if (signal.aborted || isAbortError(error)) return null;
        setState({ status: "error", error });
        return null;
      }
    },

    setOpen(open) {
      if (open !== state.open) setState({ open });
    },

    setOptions(next) {
      const before = rawOptions;
      rawOptions = { ...rawOptions, ...next };
      const kindChanged = (before.kind ?? "address") !== kind();
      // A new client is used from the next search on. Searching again here would loop in
      // React components that create their client inline on every render.
      const searchChanged =
        kindChanged ||
        before.limit !== rawOptions.limit ||
        before.includeProvisional !== rawOptions.includeProvisional ||
        String(before.municipalityCodes ?? "") !== String(rawOptions.municipalityCodes ?? "");
      if (kindChanged) {
        template = null;
        detailsController?.abort();
        setState({ slot: null, selection: null });
      }
      if (searchChanged && sanitizeQuery(state.value)) {
        serverResultsFor = null;
        setState({ open: true });
        scheduleSearch(true);
      }
    },

    clear() {
      cancelSearch();
      detailsController?.abort();
      template = null;
      serverResults = [];
      serverResultsFor = null;
      setState({ ...initialState, caret: moveCaret(0) });
    },

    destroy() {
      cancelSearch();
      detailsController?.abort();
    },
  };

  return store;
}
