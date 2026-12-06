import {
  isMunicipalityCode,
  suggestionKey,
  type AddressClient,
  type MunicipalityCode,
  type SearchKind,
  type Suggestion,
} from "@dk-address/client";
import {
  createAddressAutosuggest,
  type AddressAutosuggest,
  type AutosuggestOptions,
  type AutosuggestState,
  type LoadedSelection,
  type SelectByIdResult,
  type Selection,
} from "@dk-address/core";
import { autocomplete } from "@ui-sdk/core/autocomplete";
import { createParts, wrappedButton, wrappedChild } from "@ui-sdk/web";

// ui-sdk's Autocomplete does the combobox ARIA, keyboard, focus and popup positioning, under our
// own tags. It is an implementation detail: the elements below are the public API.

/** `<dk-address>`: the field. Its attributes are reflected by the properties of the same name. */
export interface DkAddressElement extends HTMLElement {
  /** `address` leads down to floor and door; `accessAddress` stops at the house number. */
  kind: SearchKind | null;
  /**
   * Only suggest addresses in these municipalities, like `["0101", "0147"]`. Reading it gives the
   * attribute's codes as written; the field throws a `RangeError` for one it doesn't know.
   */
  get municipalityCodes(): string[] | null;
  set municipalityCodes(codes: readonly MunicipalityCode[] | null);
  /** The most suggestions per search, from 1 to 200. */
  limit: number | null;
  /** Delay in milliseconds before searching while typing. */
  debounceMs: number | null;
  /** Include provisional addresses (DAR's "foreløbige"). */
  includeProvisional: boolean;
  /**
   * Match house numbers by prefix after a street is picked, or once a picked address's house
   * number is edited. On unless set to `false`.
   */
  houseNumberPrefix: boolean;
  /** The id of a saved address, filled in when the field connects and when its form resets. */
  defaultAddressId: string | null;
  /**
   * The picked address's id, or `""` before a pick and after the text is edited. Set it, or the
   * `address-id` attribute, to fill the field from a saved id; `""` empties the field.
   */
  addressId: string;
  /** The name a hidden input submits the picked address's id under. */
  idName: string | null;
  /** The name the text submits under in a form. */
  name: string | null;
  /** The input must have text before the form submits. */
  required: boolean;
  /** The input can't be focused or edited. */
  disabled: boolean;
  /** The input can be focused but not edited. */
  readOnly: boolean;
  /** Highlight the first suggestion while typing, so Enter picks it. */
  autoHighlight: boolean;
  /** Arrow keys wrap from the last suggestion to the first. */
  loop: boolean;
  /** The client that calls KDS. Set your own for a custom `fetch`, a proxy or tests. */
  client: AddressClient | undefined;
  /** The text in the input. */
  readonly value: string;
  /** The pick, with its details once looked up (`status`), or `null` before a pick and after the text is edited. */
  readonly selection: Selection | null;
  /** The field's state: the text, gap, suggestions, search status and selection. `null` until it connects. */
  readonly state: AutosuggestState | null;
  /**
   * Fill the field from a saved id without opening the list or taking focus. Resolves
   * `cancelled` when the field isn't connected, or when another pick or edit came first.
   */
  selectById(id: string): Promise<SelectByIdResult>;
  /** Empty the field and drop the pick. */
  clear(): void;
  addEventListener<Type extends keyof DkAddressElementEventMap>(
    type: Type,
    listener: (this: DkAddressElement, event: DkAddressElementEventMap[Type]) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<Type extends keyof DkAddressElementEventMap>(
    type: Type,
    listener: (this: DkAddressElement, event: DkAddressElementEventMap[Type]) => unknown,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}

/** `addressselect` on `<dk-address>`: a whole address was picked and its details looked up. */
export type AddressSelectEvent = CustomEvent<LoadedSelection>;

/** `statechange` on `<dk-address>`: the field's state changed. It doesn't bubble. */
export type StateChangeEvent = CustomEvent<AutosuggestState>;

/**
 * `addressidchange` on `<dk-address>`: `addressId` changed, to `value`: the picked address's id,
 * or `""`. It bubbles.
 */
export type AddressIdChangeEvent = CustomEvent<{
  value: string;
  selection: Selection | null;
}>;

/** The events of `<dk-address>`, by name, for its `addEventListener`. */
export interface DkAddressElementEventMap extends HTMLElementEventMap {
  addressselect: AddressSelectEvent;
  statechange: StateChangeEvent;
  addressidchange: AddressIdChangeEvent;
}

declare global {
  interface HTMLElementTagNameMap {
    "dk-address": DkAddressElement;
  }
  // Only the events that bubble, which a form or other element around the field hears too.
  interface HTMLElementEventMap {
    addressselect: AddressSelectEvent;
    addressidchange: AddressIdChangeEvent;
  }
}

interface ChangeDetail<Value> {
  value: Value;
  reason: string;
  item?: { value: string; label?: string };
  event?: Event;
}

type ChangeEvent<Value> = CustomEvent<ChangeDetail<Value>>;

interface Binding {
  store: AddressAutosuggest;
  state: AutosuggestState;
  byKey: Map<string, Suggestion>;
  pickHandled: boolean;
  caretRevision: number | null;
  /** The id `addressidchange` last reported. */
  id: string;
  /** The id last set, or reported: a lookup for it may still be running. */
  wantedId: string;
  stop: () => void;
}

const bindings = new WeakMap<HTMLElement, Binding>();

/** `addressId`s set before the element connected, for when it does. */
const pendingIds = new WeakMap<HTMLElement, string>();

/**
 * Fill the field from `id`, or empty it for `""`, unless that id was the last one set or reported.
 * So a framework that writes `addressidchange` back doesn't empty the text being edited.
 */
function setAddressId(binding: Binding, id: string) {
  const { state, store } = binding;
  if (id === binding.wantedId) return;
  binding.wantedId = id;
  // Clearing an empty field still stops a lookup for the id set before.
  if (!id) store.clear();
  else if (id !== state.selection?.suggestion.id) void store.selectById(id);
}

/** Empty the field. A lookup for a set id stops too, so setting that id again starts a new one. */
function clearField(binding: Binding) {
  binding.store.clear();
  binding.wantedId = "";
}

/** Our attributes, beside the ones ui-sdk's Autocomplete takes (name, required, disabled and so on). */
const kinds = {
  kind: "string",
  municipalityCodes: "list",
  limit: "number",
  debounceMs: "number",
  includeProvisional: "boolean",
  houseNumberPrefix: "boolean",
  defaultAddressId: "string",
  idName: "string",
  // The store decides these, so they get no attribute.
  defaultValue: null,
  defaultOpen: null,
  filter: null,
  items: null,
  emptyItems: null,
  inlineComplete: null,
  openOnFocus: null,
  submitOnSelect: null,
  controller: null,
} as const;

const ownAttributes = [
  "kind",
  "municipality-codes",
  "limit",
  "debounce-ms",
  "include-provisional",
  "house-number-prefix",
];

function isListShown(state: AutosuggestState): boolean {
  return state.open && state.status !== "idle";
}

/** The `municipality-codes` attribute's codes. Throws a `RangeError`, as the store would, for one it doesn't know. */
function municipalityCodesOf(el: DkAddressElement): MunicipalityCode[] | undefined {
  const codes = el.municipalityCodes ?? [];
  const known = codes.filter(isMunicipalityCode);
  if (known.length !== codes.length) {
    const unknown = codes.filter((code) => !isMunicipalityCode(code));
    throw new RangeError(
      `municipality-codes takes four-digit codes like "0101", got "${unknown.join(",")}"`,
    );
  }
  return known.length ? known : undefined;
}

function optionsOf(el: DkAddressElement): AutosuggestOptions {
  return {
    client: el.client,
    kind: el.kind === "accessAddress" ? "accessAddress" : "address",
    municipalityCodes: municipalityCodesOf(el),
    limit: el.limit ?? undefined,
    debounceMs: el.debounceMs ?? undefined,
    includeProvisional: el.includeProvisional,
    houseNumberPrefix: el.houseNumberPrefix,
  };
}

/** One `<dk-address-item>` per suggestion, reusing the elements of suggestions that stay. */
function renderItems(list: Element, suggestions: readonly Suggestion[]) {
  const existing = new Map<string, HTMLElement>();
  for (const child of list.children) {
    if (child.localName === "dk-address-item") {
      existing.set(child.getAttribute("value") ?? "", child as HTMLElement);
    }
  }
  const next = suggestions.map((suggestion) => {
    const key = suggestionKey(suggestion);
    let item = existing.get(key);
    existing.delete(key);
    if (!item) {
      item = document.createElement("dk-address-item");
      item.setAttribute("value", key);
      item.setAttribute("label", suggestion.label);
      item.dataset.type = suggestion.type;
      item.textContent = suggestion.label;
    }
    return item;
  });
  for (const item of existing.values()) item.remove();
  next.forEach((item, index) => {
    if (list.children[index] !== item) list.insertBefore(item, list.children[index] ?? null);
  });
}

const emptyText = new WeakMap<Element, DocumentFragment>();

/**
 * Keep the empty part's text out of it until a search finds nothing. It's a live region, so the
 * text appearing is what screen readers announce. ui-sdk's own empty element does the same.
 */
function showEmpty(empty: Element, show: boolean) {
  const stashed = emptyText.get(empty);
  if (show && stashed) {
    empty.append(stashed);
    emptyText.delete(empty);
  } else if (!show && !stashed) {
    const fragment = document.createDocumentFragment();
    fragment.append(...empty.childNodes);
    emptyText.set(empty, fragment);
  }
}

const anchoredByUs = new WeakSet<Element>();
let controlIds = 0;

/**
 * Line the popups up with the control, unless they name an anchor of their own. On web
 * components, ui-sdk reads `anchor` as a CSS selector, so the control needs an id.
 */
function anchorPopups(el: DkAddressElement, control: Element) {
  for (const popup of el.querySelectorAll("dk-address-popup")) {
    if (popup.hasAttribute("anchor") && !anchoredByUs.has(popup)) continue;
    if (!control.id) control.id = `dk-address-control-${++controlIds}`;
    const selector = `#${CSS.escape(control.id)}`;
    if (popup.getAttribute("anchor") !== selector) popup.setAttribute("anchor", selector);
    anchoredByUs.add(popup);
  }
}

function syncHiddenId(el: DkAddressElement, selection: Selection | null) {
  let hidden = el.querySelector<HTMLInputElement>(
    ":scope > input[type=hidden][data-dk-address-id]",
  );
  if (!el.idName) {
    hidden?.remove();
    return;
  }
  if (!hidden) {
    hidden = document.createElement("input");
    hidden.type = "hidden";
    hidden.dataset.dkAddressId = "";
    el.append(hidden);
  }
  hidden.name = el.idName;
  const form = el.getAttribute("form");
  if (form) hidden.setAttribute("form", form);
  else hidden.removeAttribute("form");
  hidden.value = selection?.suggestion.id ?? "";
}

/** Copy the store's state onto the elements: the text, the list, the caret and the attributes. */
function apply(el: DkAddressElement, binding: Binding) {
  const { state } = binding;
  const shown = isListShown(state);
  const host = el as unknown as { value: string; status: string };
  if (host.value !== state.value) host.value = state.value;
  const status = state.status === "success" ? "idle" : state.status;
  if (host.status !== status) host.status = status;
  // As a boolean property, false would drop the attribute, and ui-sdk would stop controlling `open`.
  const open = shown ? "true" : "false";
  if (el.getAttribute("open") !== open) el.setAttribute("open", open);

  for (const list of el.querySelectorAll("dk-address-list")) renderItems(list, state.suggestions);
  const nothingFound = state.status === "success" && state.suggestions.length === 0;
  for (const empty of el.querySelectorAll("dk-address-empty")) showEmpty(empty, nothingFound);

  const control = el.querySelector("dk-address-control");
  control?.toggleAttribute("data-open", shown);
  control?.toggleAttribute("data-loading", state.status === "loading");
  if (control) anchorPopups(el, control);

  syncHiddenId(el, state.selection);
  placeCaret(el, binding);
}

/** Move the caret where the store asks after a pick, only in a focused input. */
function placeCaret(el: DkAddressElement, binding: Binding) {
  const { caret, value } = binding.state;
  if (!caret || caret.revision === binding.caretRevision) return;
  binding.caretRevision = caret.revision;
  const input = el.querySelector<HTMLInputElement>("dk-address-input input");
  const place = () => {
    if (!input || input.ownerDocument.activeElement !== input || input.value !== value) return;
    input.setSelectionRange(caret.position, caret.position);
  };
  place();
  // ui-sdk writes the input's value after this runs, which moves the caret to the end again.
  requestAnimationFrame(place);
}

function bind(el: DkAddressElement): Binding {
  const store = createAddressAutosuggest({
    ...optionsOf(el),
    onSelect: (selection) => {
      el.dispatchEvent(new CustomEvent("addressselect", { detail: selection, bubbles: true }));
    },
  });
  const listeners = new AbortController();
  const { signal } = listeners;
  const binding: Binding = {
    store,
    state: store.getState(),
    byKey: new Map(),
    pickHandled: false,
    caretRevision: null,
    id: "",
    wantedId: "",
    stop: () => {},
  };

  const pick = (key: string | null | undefined) => {
    const suggestion = key ? binding.byKey.get(key) : undefined;
    if (suggestion) void store.select(suggestion);
  };

  const unsubscribe = store.subscribe(() => {
    const state = store.getState();
    if (state.suggestions !== binding.state.suggestions) {
      binding.byKey = new Map(state.suggestions.map((s) => [suggestionKey(s), s]));
    }
    binding.state = state;
    apply(el, binding);
    el.dispatchEvent(new CustomEvent("statechange", { detail: state }));
    const id = state.selection?.suggestion.id ?? "";
    if (id !== binding.id) {
      binding.id = id;
      binding.wantedId = id;
      el.dispatchEvent(
        new CustomEvent("addressidchange", {
          detail: { value: id, selection: state.selection },
          bubbles: true,
        }),
      );
    }
  });

  el.addEventListener(
    "valuechange",
    (event) => {
      const { detail } = event as ChangeEvent<string>;
      switch (detail.reason) {
        case "imperative":
          return;
        case "item-press":
          // The store decides the text and caret after a pick.
          event.preventDefault();
          binding.pickHandled = true;
          pick(detail.item?.value);
          return;
        case "clear-press":
          clearField(binding);
          return;
        case "escape-key":
          // ui-sdk puts back the text last typed, which is stale once a pick rewrote it.
          event.preventDefault();
          return;
        default:
          store.setInput(detail.value);
      }
    },
    { signal },
  );

  el.addEventListener(
    "openchange",
    (event) => {
      const { detail } = event as ChangeEvent<boolean>;
      if (detail.reason === "imperative") return;
      if (detail.reason === "item-press") {
        // When a pick's label equals the current text, ui-sdk skips the text change and the
        // pick only shows up here. A tap highlights nothing, so read the item it landed on.
        const target = detail.event?.target;
        const item =
          (target instanceof Element ? target.closest("dk-address-item") : null) ??
          el.querySelector("dk-address-item[data-highlighted]");
        const key = item?.getAttribute("value");
        queueMicrotask(() => {
          if (!binding.pickHandled) pick(key);
          binding.pickHandled = false;
        });
        event.preventDefault();
        return;
      }
      store.setOpen(detail.value);
    },
    { signal },
  );

  // ui-sdk reports no reset while the text is controlled, so follow the form ourselves.
  el.ownerDocument.addEventListener(
    "reset",
    (event) => {
      const form = el.querySelector<HTMLInputElement>("dk-address-input input")?.form;
      if (!form || event.target !== form) return;
      // A reset button's form resets its controls after this event, and after its microtasks.
      setTimeout(() => {
        clearField(binding);
        if (el.defaultAddressId) setAddressId(binding, el.defaultAddressId);
      });
    },
    { signal },
  );

  const observer = new MutationObserver((records) => {
    const names = new Set(records.map((record) => record.attributeName));
    if (names.delete("address-id")) setAddressId(binding, el.getAttribute("address-id") ?? "");
    if (names.size > 0) store.setOptions(optionsOf(el));
  });
  observer.observe(el, { attributeFilter: [...ownAttributes, "address-id"] });

  binding.stop = () => {
    unsubscribe();
    listeners.abort();
    observer.disconnect();
    store.destroy();
  };
  apply(el, binding);
  // A property set before the element was defined is an own property, hiding our accessor.
  if (Object.hasOwn(el, "addressId")) {
    const id = (el as { addressId?: unknown }).addressId;
    delete (el as { addressId?: unknown }).addressId;
    pendingIds.set(el, typeof id === "string" ? id : "");
  }
  const startId = pendingIds.get(el) ?? el.getAttribute("address-id") ?? el.defaultAddressId;
  pendingIds.delete(el);
  if (startId) setAddressId(binding, startId);
  return binding;
}

const parts = createParts(autocomplete, {
  root: {
    tag: "dk-address",
    display: "block",
    kinds,
    // Our own options aren't in the Autocomplete's type, which `defaults` is keyed by.
    defaults: { houseNumberPrefix: true } as object,
    properties: ["client"],
    options: () => ({ filter: false }),
    render: (host) => {
      const el = host as DkAddressElement;
      const binding = bindings.get(el);
      if (binding) binding.store.setOptions(optionsOf(el));
      else bindings.set(el, bind(el));
      return () => {
        // Runs before each render as well as when the element is gone, so check which.
        queueMicrotask(() => {
          if (el.isConnected) return;
          bindings.get(el)?.stop();
          bindings.delete(el);
        });
      };
    },
  },
  label: "dk-address-label",
  input: { tag: "dk-address-input", target: wrappedChild("input"), display: "contents" },
  clear: { tag: "dk-address-clear", target: wrappedButton, display: "contents" },
  content: { tag: "dk-address-popup", display: "block" },
  status: { tag: "dk-address-status", display: "block" },
  empty: { tag: "dk-address-empty", display: "block" },
  list: { tag: "dk-address-list", display: "block" },
  item: { tag: "dk-address-item", display: "block" },
});

// The optional box around the input and clear button, which the popup lines up with. Only in a
// browser: on a server, where pages import this to render, there's no HTMLElement to extend.
if (typeof customElements !== "undefined" && !customElements.get("dk-address-control")) {
  customElements.define("dk-address-control", class extends HTMLElement {});
  const style = document.createElement("style");
  style.textContent = ":where(dk-address-control) { display: block; }";
  document.head.append(style);
}

const Root = parts.Root;
if (Root) {
  Object.defineProperties(Root.prototype, {
    state: {
      get(this: DkAddressElement) {
        return bindings.get(this)?.state ?? null;
      },
    },
    selection: {
      get(this: DkAddressElement) {
        return bindings.get(this)?.state.selection ?? null;
      },
    },
    addressId: {
      get(this: DkAddressElement) {
        const binding = bindings.get(this);
        return binding ? binding.id : (pendingIds.get(this) ?? "");
      },
      set(this: DkAddressElement, id: unknown) {
        const value = typeof id === "string" ? id : "";
        const binding = bindings.get(this);
        if (binding) setAddressId(binding, value);
        else pendingIds.set(this, value);
      },
    },
    selectById: {
      value(this: DkAddressElement, id: string) {
        const binding = bindings.get(this);
        return binding
          ? binding.store.selectById(id)
          : Promise.resolve({
              status: "cancelled",
              selection: null,
              error: null,
            } satisfies SelectByIdResult);
      },
    },
    clear: {
      value(this: DkAddressElement) {
        const binding = bindings.get(this);
        if (binding) clearField(binding);
      },
    },
  });
}
