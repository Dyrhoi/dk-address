import {
  createClient,
  isAbortError,
  MAX_QUERY_LENGTH,
  sanitizeQuery,
  type AccessAddress,
  type AccessAddressSuggestion,
  type Address,
  type AddressSuggestion,
  type AdressevaelgerClient,
  type SearchKind,
  type Suggestion,
} from "@dk-address/client";
import type {
  AddressFields,
  AddressFieldValues,
  AddressStreetField,
  IsAddressFieldsDefinition,
} from "./fields.ts";
import { matchHouseNumbers, mergeSuggestions } from "./house-numbers.ts";
import { planSelection, type SlotTemplate } from "./refine.ts";
import { readSlot, type Slot } from "./slot.ts";

export type AutosuggestStatus = "idle" | "loading" | "success" | "error";

/** The suggestion types that finish a search. */
export type SelectedSuggestion = AddressSuggestion | AccessAddressSuggestion;
export type SelectedDetails = Address | AccessAddress;

/** A finished pick, and the full address once it's looked up. */
export interface Selection {
  /** The suggestion that was picked. */
  suggestion: SelectedSuggestion;
  /** `loading` while details are fetched. Always `success` when `fetchDetails` is off. */
  status: "loading" | "success" | "error";
  /** The full address from KDS, or `null` until it's loaded, when it failed, or without `fetchDetails`. */
  details: SelectedDetails | null;
  /** Why looking up the details failed, while `status` is `error`. */
  error: unknown;
}

/** Where the input's caret should go. `revision` changes every time the store moves it. */
export interface Caret {
  /** The index in the input's text. */
  position: number;
  /** Changes every time the store moves the caret, even to the same position. */
  revision: number;
}

export interface AutosuggestState<Values extends Record<string, string> = Record<string, string>> {
  /** The text in the input. */
  value: string;
  /** Set when the store wants the caret moved (after a pick). `null` while the user types. */
  caret: Caret | null;
  /** The gap a refinement left, while the user is filling it. */
  slot: Slot | null;
  /** Suggestions for the current text. */
  suggestions: readonly Suggestion[];
  /** The search's progress. `error` when KDS couldn't be reached or answered with an error. */
  status: AutosuggestStatus;
  /** The search's error while `status` is `error`. */
  error: unknown;
  /** Whether the suggestion list should show. Bindings also hide it when it is empty. */
  open: boolean;
  /**
   * Set after a final pick. With `fields`, it stays only while every field still holds what the
   * pick wrote: editing one clears it.
   */
  selection: Selection | null;
  /**
   * Each field's text when the store splits addresses into `fields`; `{}` without them.
   * @remarks `Record<string, string>`
   * @fumadocsType `Record<string, string>`
   */
  fields: Values;
  /** Whether to show the fields: after a pick, a failed search or lookup, or `expand()`. */
  expanded: boolean;
}

export interface AutosuggestOptions<Fields extends AddressFields = AddressFields> {
  /**
   * The client that calls KDS. Pass your own for a custom `fetch`, a proxy or tests. A new client
   * is used from the next search and doesn't search again itself, so it's safe to create inline.
   * @defaultValue `createClient()`
   */
  client?: AdressevaelgerClient;
  /**
   * `address` leads down to floor and door; `accessAddress` stops at the house number.
   * @defaultValue `"address"`
   */
  kind?: SearchKind;
  /**
   * Delay in milliseconds before searching while typing. Picks search immediately.
   * @defaultValue `100`
   */
  debounceMs?: number;
  /**
   * The most suggestions per search, from 1 to 200.
   * @defaultValue `100`, KDS's own default
   */
  limit?: number;
  /** Only suggest addresses in these municipalities, e.g. `["0101", "0147"]`. */
  municipalityCodes?: readonly (string | number)[];
  /**
   * Include provisional addresses (DAR's "foreløbige").
   * @defaultValue `false`
   */
  includeProvisional?: boolean;
  /**
   * Fetch the street's house numbers after a street is picked and match them by prefix
   * (KDS itself only matches whole house numbers). About 20 KB gzipped per street.
   * @defaultValue `true`
   */
  houseNumberPrefix?: boolean;
  /**
   * Look up the full address after a final pick. `fields` are filled from it, so it can't be
   * turned off with them.
   * @defaultValue `true`
   * @remarks `boolean`
   * @fumadocsType `boolean`
   */
  fetchDetails?: IsAddressFieldsDefinition<Fields> extends true ? true : boolean;
  /** Called after a final pick, once details are loaded (or straight away without `fetchDetails`). */
  onSelect?: (selection: Selection) => void;
  /**
   * Split a picked address into these fields, made with `addressFields()`. A failed search or
   * lookup shows them empty, so the address can be typed by hand.
   * @remarks `AddressFields`
   * @fumadocsType `AddressFields`
   */
  fields?: Fields;
  /**
   * The field the input turns into after a pick: the one holding `street`. Without it the input
   * keeps the whole address and works as a search above the fields.
   * @remarks `string`
   * @fumadocsType `string`
   */
  searchField?: AddressStreetField<Fields>;
}

export interface AddressAutosuggest<Fields extends AddressFields = AddressFields> {
  /** The current state. */
  getState(): AutosuggestState<AddressFieldValues<Fields>>;
  /** Call `listener` on every change. Returns a function that unsubscribes. */
  subscribe(listener: () => void): () => void;
  /** Call on every input change. */
  setInput(value: string): void;
  /** Pick a suggestion: refines the text or finishes the search depending on its type. */
  select(suggestion: Suggestion): Promise<void>;
  /** Prefill from a stored id (an address id, or an access address id when `kind` is `accessAddress`). */
  selectById(id: string): Promise<Selection | null>;
  /** Open or close the suggestion list. */
  setOpen(open: boolean): void;
  /** Change options. Changing `kind`, `limit`, `municipalityCodes` or `includeProvisional` searches again. */
  setOptions(options: AutosuggestOptions<Fields>): void;
  /**
   * Set one field's text, as when someone types in it. Typing in the `searchField` searches, like
   * `setInput`. Once a field no longer holds what a pick wrote, `selection` is cleared.
   */
  setField(name: keyof AddressFieldValues<Fields> & string, value: string): void;
  /** Show the fields without a pick, so the address can be typed by hand. */
  expand(): void;
  /** Empty the input, the selection and every field, and hide the fields again. */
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
  fields: {},
  expanded: false,
};

/** Every field of `fields` empty, or with the text it had in `keep`. */
function emptyFields(
  fields: AddressFields | undefined,
  keep: Record<string, string> = {},
): Record<string, string> {
  return Object.fromEntries((fields?.fields ?? []).map(({ name }) => [name, keep[name] ?? ""]));
}

function postalCodeOf(details: SelectedDetails): string {
  return (details.type === "address" ? details.accessAddress : details).postalCode.code;
}

/** What a pick wrote into the fields, and the address's postal code. */
interface Picked {
  fields: Record<string, string>;
  postalCode: string;
}

/**
 * The address field's behaviour without a framework: search, refining with the caret in a gap,
 * and the details lookup. Connect it to your own input.
 *
 * ```ts
 * const store = createAddressAutosuggest({ onSelect: (selection) => save(selection.details) });
 * store.subscribe(() => render(store.getState()));
 * input.addEventListener("input", () => store.setInput(input.value));
 * ```
 * @fumadocsType `(options?: AutosuggestOptions) => AddressAutosuggest`
 */
export function createAddressAutosuggest<Fields extends AddressFields = AddressFields>(
  initialOptions: AutosuggestOptions<Fields> = {},
): AddressAutosuggest<Fields> {
  // Inside, fields are plain strings by name. The types above check the names against the
  // definition, so `as` here only drops what the compiler already checked.
  let rawOptions = initialOptions as unknown as AutosuggestOptions;
  let defaultClient: AdressevaelgerClient | undefined;
  const client = () => rawOptions.client ?? (defaultClient ??= createClient());
  const kind = () => rawOptions.kind ?? "address";
  const definition = () => rawOptions.fields;
  /** The field the input stands for, when there are fields. */
  const searchField = () => (rawOptions.fields ? rawOptions.searchField : undefined);

  let state: AutosuggestState = { ...initialState, fields: emptyFields(rawOptions.fields) };
  let picked: Picked | null = null;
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
    // The input is the search field: its text is the field's text.
    const field = searchField();
    if (field !== undefined && state.fields[field] !== state.value) {
      state = { ...state, fields: { ...state.fields, [field]: state.value } };
    }
    for (const listener of listeners) listener();
  }

  /** Whether the current selection still describes what the input says. */
  function selectionHolds(value: string): boolean {
    const field = searchField();
    if (picked && field !== undefined) return picked.fields[field] === value;
    return state.selection?.suggestion.label === value;
  }

  /** Fill the fields from a picked address; the input becomes the search field. */
  function fillFields(details: SelectedDetails, fields: AddressFields): Partial<AutosuggestState> {
    const values = fields.format(details);
    picked = { fields: values, postalCode: postalCodeOf(details) };
    const field = searchField();
    const text = field === undefined ? undefined : values[field];
    return text === undefined
      ? { fields: values, expanded: true }
      : { fields: values, expanded: true, value: text, caret: moveCaret(text.length) };
  }

  /**
   * After a pick has filled the fields, a search from the input adds the picked postal code
   * while its field still holds it, so `Vesterbrogade 28, st. 2` stays in 1620 instead of finding
   * every Vesterbrogade 28. KDS ignores district names, but reads a postal code anywhere.
   */
  function scopedQuery(value: string): string {
    const field = searchField();
    if (!picked || field === undefined || /\b\d{4}\b/.test(value)) return value;
    const postal = definition()?.fields.find((entry) => entry.parts.includes("postalCode"));
    if (!postal || postal.name === field) return value;
    if (state.fields[postal.name] !== picked.fields[postal.name]) return value;
    // Make room, or the client's cut to KDS's length takes the postal code instead.
    const scope = `, ${picked.postalCode}`;
    const text = sanitizeQuery(value)
      .slice(0, MAX_QUERY_LENGTH - scope.length)
      .trimEnd();
    return `${text}${scope}`;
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

  /**
   * Cancel any search. One that's still out never settles `status`, so this returns the status
   * of the suggestions already showing, for the caller to set.
   */
  function cancelSearch(): Partial<AutosuggestState> {
    clearTimeout(timer);
    timer = undefined;
    searchController?.abort();
    searchController = undefined;
    searchSequence += 1;
    if (state.status !== "loading") return {};
    return { status: state.suggestions.length > 0 ? "success" : "idle" };
  }

  /** Cancel any search and empty and close the list, for the caller to set. */
  function endSearch(): Partial<AutosuggestState> {
    cancelSearch();
    serverResults = [];
    serverResultsFor = null;
    return { suggestions: [], status: "idle", error: null, open: false };
  }

  function scheduleSearch(immediate: boolean): void {
    clearTimeout(timer);
    timer = undefined;
    const value = state.value;
    if (!sanitizeQuery(value)) {
      setState(endSearch());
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
      const results = await client().search(scopedQuery(value), {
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
      // Without search, the fields are how the address gets typed.
      setState({
        status: "error",
        error,
        suggestions: currentSuggestions(),
        expanded: state.expanded || definition() !== undefined,
      });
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
          expanded: state.expanded || definition() !== undefined,
        });
        return;
      }
      const selection: Selection = { suggestion, status: "success", details, error: null };
      const fields = definition();
      setState({ selection, ...(fields && fillFields(details, fields)) });
      rawOptions.onSelect?.(selection);
    } catch (error) {
      if (!isCurrent() || isAbortError(error)) return;
      setState({
        selection: { suggestion, status: "error", details: null, error },
        expanded: state.expanded || definition() !== undefined,
      });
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
      const selection = selectionHolds(value) ? state.selection : null;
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
      template = null;
      picked = null;
      const fetchDetails = rawOptions.fetchDetails !== false;
      const selection: Selection = {
        suggestion,
        status: fetchDetails ? "loading" : "success",
        details: null,
        error: null,
      };
      // The list keeps its suggestions, so it can be reopened to pick another. The input shows
      // the whole address until the details split it into the fields.
      setState({
        ...cancelSearch(),
        value: plan.value,
        caret: moveCaret(plan.caret),
        slot: null,
        open: false,
        selection,
      });
      if (fetchDetails) {
        await loadDetails(suggestion);
      } else {
        // Only reachable from JavaScript: the types require `fetchDetails` with `fields`.
        if (definition()) setState({ expanded: true });
        rawOptions.onSelect?.(selection);
      }
    },

    async selectById(id) {
      template = null;
      detailsController?.abort();
      const controller = new AbortController();
      detailsController = controller;
      const signal = controller.signal;
      // A prefill ends the search, and replaces a pick whose details were still loading.
      setState({
        ...endSearch(),
        slot: null,
        selection: state.selection?.status === "loading" ? null : state.selection,
      });
      try {
        const details =
          kind() === "address"
            ? await client().getAddress(id, { signal })
            : await client().getAccessAddress(id, { signal });
        if (signal.aborted) return null;
        if (!details) {
          // Like a pick that can't be found: show the fields, so the address can be typed by hand.
          setState({ expanded: state.expanded || definition() !== undefined });
          return null;
        }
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
        picked = null;
        const fields = definition();
        setState({
          // Again, in case an option change searched while the details loaded.
          ...endSearch(),
          value: details.label,
          caret: moveCaret(details.label.length),
          slot: null,
          selection,
          ...(fields && fillFields(details, fields)),
        });
        rawOptions.onSelect?.(selection);
        return selection;
      } catch (error) {
        if (signal.aborted || isAbortError(error)) return null;
        // Like a failed pick: show the fields, so the address can be typed by hand.
        setState({
          status: "error",
          error,
          expanded: state.expanded || definition() !== undefined,
        });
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
      // React components may define their fields inline, so only a different split counts.
      if (JSON.stringify(before.fields?.fields) !== JSON.stringify(rawOptions.fields?.fields)) {
        const fields = rawOptions.fields;
        const details = state.selection?.details;
        if (fields && details) {
          setState(fillFields(details, fields));
        } else {
          picked = null;
          setState({
            fields: emptyFields(fields, state.fields),
            expanded: fields ? state.expanded : false,
          });
        }
      }
      if (searchChanged && sanitizeQuery(state.value)) {
        serverResultsFor = null;
        setState({ open: true });
        scheduleSearch(true);
      }
    },

    setField(name, value) {
      if (name === searchField()) {
        store.setInput(value);
        return;
      }
      if (!(name in state.fields) || state.fields[name] === value) return;
      const selection = state.selection && picked?.fields[name] === value ? state.selection : null;
      if (!selection) detailsController?.abort();
      setState({ fields: { ...state.fields, [name]: value }, selection });
    },

    expand() {
      if (!state.expanded) setState({ expanded: true });
    },

    clear() {
      endSearch();
      detailsController?.abort();
      template = null;
      picked = null;
      setState({ ...initialState, fields: emptyFields(definition()), caret: moveCaret(0) });
    },

    destroy() {
      // The store stays usable afterwards, and nothing else will settle what this cancels.
      const patch = cancelSearch();
      detailsController?.abort();
      if (state.open) patch.open = false;
      if (state.selection?.status === "loading") patch.selection = null;
      if (Object.keys(patch).length > 0) setState(patch);
    },
  };

  return store as unknown as AddressAutosuggest<Fields>;
}
