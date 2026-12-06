"use client";

import {
  Autocomplete,
  AutocompleteClear,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteLabel,
  AutocompleteList,
  AutocompleteStatus,
} from "@ui-sdk/react/autocomplete";
import {
  createContext,
  Fragment,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import { suggestionKey, type SearchKind, type Suggestion } from "@dk-address/client";
import type {
  AddressAutosuggest,
  AddressFields,
  AddressFieldValues,
  AddressPart,
  AutosuggestState,
  SelectByIdResult,
} from "@dk-address/core";
import { useAutosuggest, type UseAddressAutosuggestOptions } from "./use-address-autosuggest.ts";
import { addressIdOf } from "./use-address-id.ts";

// ui-sdk's Autocomplete does the combobox ARIA, keyboard, focus and popup positioning.
// It is an implementation detail: the parts below are the public API.

interface AddressInputContextValue {
  store: AddressAutosuggest;
  state: AutosuggestState;
  /** The field's `kind` and `fields`, which the hooks check their options against. */
  kind: SearchKind;
  fields: AddressFields | undefined;
  /** `store.clear()`, also forgetting an id still being looked up. */
  clear: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
  /** The rendered `Control`, which the popup lines up with instead of the bare input. */
  control: HTMLElement | null;
  setControl: (control: HTMLElement | null) => void;
}

const AddressInputContext = createContext<AddressInputContextValue | null>(null);

function useAddressInputContext(part: string): AddressInputContextValue {
  const context = use(AddressInputContext);
  if (!context) throw new Error(`<AddressInput.${part}> must be inside <AddressInput>`);
  return context;
}

/** The suggestion each rendered `Item` shows, by its element. */
const itemKeys = new WeakMap<Element, string>();

/** The suggestion of the item an event landed on, if it landed on one. */
function pressedKey(target: EventTarget | null | undefined): string | undefined {
  for (let node = target instanceof Element ? target : null; node; node = node.parentElement) {
    const key = itemKeys.get(node);
    if (key) return key;
  }
  return undefined;
}

function isListShown(state: AutosuggestState): boolean {
  return state.open && state.status !== "idle";
}

/** Run `onReset` once the input's form has reset its controls. */
function useFormReset(inputRef: RefObject<HTMLInputElement | null>, onReset: () => void) {
  const latest = useRef(onReset);
  useLayoutEffect(() => {
    latest.current = onReset;
  });
  useEffect(() => {
    const doc = inputRef.current?.ownerDocument ?? document;
    const listener = (event: Event) => {
      const form = inputRef.current?.form;
      if (!form || event.target !== form) return;
      // A reset button's form resets its controls after this event, and after its microtasks.
      setTimeout(() => latest.current());
    };
    doc.addEventListener("reset", listener);
    return () => doc.removeEventListener("reset", listener);
  }, [inputRef]);
}

/** `AddressInput`'s own props, beside the options it shares with `useAddressAutosuggest`. */
export interface AddressInputOwnProps {
  /** The parts: `Label`, `Control`, `Input`, `Popup` and the rest, and your own components. */
  children?: ReactNode;
  /**
   * The name the text submits under in a form.
   * @defaultValue `searchField`, when there are `fields`
   */
  name?: string;
  /**
   * The name a hidden input submits the picked address's id under. It's empty before a pick and
   * once the text is edited.
   */
  idName?: string;
  /** The input must have text before the form submits. */
  required?: boolean;
  /** The input can't be focused or edited. */
  disabled?: boolean;
  /** The input can be focused but not edited. */
  readOnly?: boolean;
  /**
   * Highlight the first suggestion while typing, so Enter picks it.
   * @defaultValue `false`
   */
  autoHighlight?: boolean;
  /**
   * Arrow keys wrap from the last suggestion to the first.
   * @defaultValue `false`
   */
  loop?: boolean;
}

/**
 * `AddressInput`'s props: the options it shares with `useAddressAutosuggest`, typed by `kind`
 * and `fields`, and its own.
 */
export type AddressInputProps<
  Kind extends SearchKind = SearchKind,
  Fields extends AddressFields = AddressFields,
> = UseAddressAutosuggestOptions<Kind, Fields> & AddressInputOwnProps;

function AddressInputRoot<
  Kind extends SearchKind = "address",
  Fields extends AddressFields = AddressFields,
>({
  children,
  name,
  idName,
  required,
  disabled,
  readOnly,
  autoHighlight,
  loop,
  ...options
}: AddressInputProps<Kind, Fields>) {
  const { store, state, inputRef, ids } = useAutosuggest<Kind, Fields>(options);
  const { clear, setAddressId } = ids;
  const { defaultAddressId } = options;
  useFormReset(inputRef, () => {
    clear();
    if (defaultAddressId) setAddressId(defaultAddressId);
  });

  const byKey = useMemo(
    () => new Map(state.suggestions.map((suggestion) => [suggestionKey(suggestion), suggestion])),
    [state.suggestions],
  );
  const [control, setControl] = useState<HTMLElement | null>(null);
  const kind = options.kind ?? "address";
  const { fields } = options;
  const context = useMemo<AddressInputContextValue>(
    () => ({ store, state, kind, fields, clear, inputRef, control, setControl }),
    [store, state, kind, fields, clear, inputRef, control],
  );

  const highlightedRef = useRef<string | null>(null);
  const pickHandledRef = useRef(false);
  const pick = (value: string | null | undefined) => {
    const suggestion = value ? byKey.get(value) : undefined;
    if (suggestion) void store.select(suggestion);
  };

  return (
    <AddressInputContext value={context}>
      <Autocomplete
        value={state.value}
        open={isListShown(state)}
        filter={false}
        status={state.status === "success" ? "idle" : state.status}
        name={name ?? (options.fields ? options.searchField : undefined)}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        autoHighlight={autoHighlight}
        loop={loop}
        onHighlight={(value) => {
          highlightedRef.current = value;
        }}
        onValueChange={(next, details) => {
          if (details.reason === "item-press" && details.item) {
            // The store decides the text and caret after a pick.
            details.cancel();
            pickHandledRef.current = true;
            pick(details.item.value);
            return;
          }
          if (details.reason === "clear-press") {
            clear();
            return;
          }
          if (details.reason === "reset") {
            // ui-sdk would put back no text; `useFormReset` puts back `defaultAddressId`.
            details.cancel();
            return;
          }
          if (details.reason === "escape-key") {
            // ui-sdk puts back the text last typed, which is stale once a pick rewrote it.
            // Escape only closes the list here.
            details.cancel();
            return;
          }
          store.setInput(next);
        }}
        onOpenChange={(next, details) => {
          if (details.reason === "item-press") {
            // When a pick's label equals the current text, ui-sdk skips the text change and the
            // pick only shows up here. A tap highlights nothing, so read the item it landed on.
            const key = pressedKey(details.event?.target) ?? highlightedRef.current;
            queueMicrotask(() => {
              if (!pickHandledRef.current) pick(key);
              pickHandledRef.current = false;
            });
            // The store decides: it keeps the list open to refine, or closes it when done.
            details.cancel();
            return;
          }
          store.setOpen(next);
        }}
      >
        {children}
        {idName && <input type="hidden" name={idName} value={addressIdOf(state)} />}
      </Autocomplete>
    </AddressInputContext>
  );
}

export type AddressInputLabelProps = ComponentProps<typeof AutocompleteLabel>;

/** Names the input. Renders a `label`. */
function Label(props: AddressInputLabelProps) {
  useAddressInputContext("Label");
  return <AutocompleteLabel {...props} />;
}

export type AddressInputControlProps = ComponentProps<"div">;

/**
 * Optional box around the input and clear button, for styling them as one field. The popup
 * lines up with it, and `--anchor-width` is its width.
 * Has `data-open` while suggestions show and `data-loading` while searching.
 */
function Control({ ref, ...props }: AddressInputControlProps) {
  const { state, setControl } = useAddressInputContext("Control");
  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      setControl(node);
      if (typeof ref === "function") {
        const cleanup = ref(node);
        // React calls a returned cleanup instead of calling the ref with null.
        if (typeof cleanup === "function") {
          return () => {
            setControl(null);
            cleanup();
          };
        }
      } else if (ref) {
        ref.current = node;
      }
      return undefined;
    },
    [ref, setControl],
  );
  return (
    <div
      data-open={isListShown(state) ? "" : undefined}
      data-loading={state.status === "loading" ? "" : undefined}
      {...props}
      ref={setRef}
    />
  );
}

export type AddressInputInputProps = ComponentProps<typeof AutocompleteInput>;

/** The text field. Renders an `input` with the combobox role. */
function Input({ ref, ...props }: AddressInputInputProps) {
  const { inputRef } = useAddressInputContext("Input");
  const setRef = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
      return undefined;
    },
    [ref, inputRef],
  );
  return <AutocompleteInput {...props} ref={setRef} />;
}

export type AddressInputClearProps = ComponentProps<typeof AutocompleteClear>;

/** Empties the field and keeps focus in it. Renders a `button`. */
function Clear(props: AddressInputClearProps) {
  useAddressInputContext("Clear");
  return <AutocompleteClear {...props} />;
}

export type AddressInputPopupProps = ComponentProps<typeof AutocompleteContent>;

/**
 * The suggestions popup, positioned against `Control` when there is one, otherwise against
 * the input. Use `side`, `align` and the offsets to place it, or `anchor` to line it up with
 * another element; `--anchor-width` and `--available-height` help size it.
 */
function Popup({ anchor, ...props }: AddressInputPopupProps) {
  const { control } = useAddressInputContext("Popup");
  return (
    <AutocompleteContent
      {...props}
      anchor={anchor !== undefined ? anchor : (control ?? undefined)}
    />
  );
}

export type AddressInputStatusProps = ComponentProps<typeof AutocompleteStatus>;

/** Announces loading and result counts. Children can be a function of `{ loading, count }`. */
function Status(props: AddressInputStatusProps) {
  useAddressInputContext("Status");
  return <AutocompleteStatus {...props} />;
}

export type AddressInputEmptyProps = ComponentProps<typeof AutocompleteEmpty>;

/** Shows when a search finds nothing. Children can be a function of `{ empty, loading, query }`. */
function Empty(props: AddressInputEmptyProps) {
  useAddressInputContext("Empty");
  return <AutocompleteEmpty {...props} />;
}

export type AddressInputListProps = Omit<ComponentProps<typeof AutocompleteList>, "children"> & {
  /** A function of each suggestion, your own items, or nothing for one `Item` per suggestion. */
  children?: ReactNode | ((suggestion: Suggestion, index: number) => ReactNode);
};

/** The listbox holding the suggestions. */
function List({ children, ...props }: AddressInputListProps) {
  const { state } = useAddressInputContext("List");
  const content =
    typeof children === "function"
      ? state.suggestions.map((suggestion, index) => (
          <Fragment key={suggestionKey(suggestion)}>{children(suggestion, index)}</Fragment>
        ))
      : (children ??
        state.suggestions.map((suggestion) => (
          <Item key={suggestionKey(suggestion)} suggestion={suggestion} />
        )));
  return <AutocompleteList {...props}>{content}</AutocompleteList>;
}

export type AddressInputItemProps = Omit<
  ComponentProps<typeof AutocompleteItem>,
  "value" | "label"
> & {
  /** The suggestion this item shows and picks. */
  suggestion: Suggestion;
};

/**
 * One suggestion. Shows its label unless you pass children. Has `data-type` with the
 * suggestion's type and `data-highlighted` while highlighted.
 */
function Item({ suggestion, children, ref, ...props }: AddressInputItemProps) {
  useAddressInputContext("Item");
  const key = suggestionKey(suggestion);
  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (node) itemKeys.set(node, key);
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
      return undefined;
    },
    [ref, key],
  );
  return (
    <AutocompleteItem
      data-type={suggestion.type}
      {...props}
      ref={setRef}
      value={key}
      label={suggestion.label}
    >
      {children ?? suggestion.label}
    </AutocompleteItem>
  );
}

export interface UseAddressInputResult<
  Kind extends SearchKind = SearchKind,
  Fields extends AddressFields = AddressFields,
> {
  /**
   * The store's state: the text, caret, gap, suggestions, status and selection.
   * @remarks `AutosuggestState`
   * @fumadocsType `AutosuggestState`
   */
  state: AutosuggestState<Kind, AddressFieldValues<Fields>>;
  /** Pick a suggestion, as if it was clicked. */
  select(suggestion: Suggestion): Promise<void>;
  /**
   * Prefill from a stored id. Fills the text without opening the list or taking focus.
   * @remarks `Promise<SelectByIdResult>`
   * @fumadocsType `(id: string) => Promise<SelectByIdResult>`
   */
  selectById(id: string): Promise<SelectByIdResult<Kind>>;
  /** Show the `fields` without a pick, so the address can be typed by hand. */
  expand(): void;
  /** Empty the input, the selection and the fields. */
  clear(): void;
}

/** What the hooks need from `addressInputOptions()` to type what they return. */
export interface AddressInputShape<Kind extends SearchKind, Fields extends AddressFields> {
  kind?: Kind;
  fields?: Fields;
}

function sameFields(a: AddressFields, b: AddressFields | undefined): boolean {
  return JSON.stringify(a.fields) === JSON.stringify(b?.fields);
}

/**
 * The context, once `options` are checked against the field it belongs to, so the types they
 * give the hook hold.
 */
function useCheckedContext(
  hook: string,
  options: AddressInputShape<SearchKind, AddressFields> | undefined,
): AddressInputContextValue {
  const context = useAddressInputContext(hook);
  if (!options) return context;
  const kind = options.kind ?? "address";
  if (kind !== context.kind) {
    throw new Error(`${hook}() got kind "${kind}", but its <AddressInput> has "${context.kind}"`);
  }
  if (options.fields && !sameFields(options.fields, context.fields)) {
    throw new Error(`${hook}() got other fields than its <AddressInput> has`);
  }
  return context;
}

/**
 * Read the state and act on it from anywhere inside `<AddressInput>`. Pass the options made
 * with `addressInputOptions()` to type the selection by `kind` and the fields by `fields`.
 * @fumadocsType `(options?: UseAddressAutosuggestOptions) => UseAddressInputResult`
 */
export function useAddressInput(): UseAddressInputResult;
export function useAddressInput<
  Kind extends SearchKind = "address",
  Fields extends AddressFields = AddressFields,
>(options: AddressInputShape<Kind, Fields>): UseAddressInputResult<Kind, Fields>;
export function useAddressInput(
  options?: AddressInputShape<SearchKind, AddressFields>,
): UseAddressInputResult {
  const { store, state, clear } = useCheckedContext("useAddressInput", options);
  return {
    state,
    select: store.select,
    selectById: store.selectById,
    expand: store.expand,
    clear,
  };
}

/** Props for an input that edits one field. Spread them, then override what you need. */
export interface AddressFieldProps {
  /** The field's name, so a form submits it under that name. */
  name: string;
  /** The field's text. */
  value: string;
  /** Sets the field's text from an input's change event. */
  onChange: (event: { target: { value: string } }) => void;
  /**
   * Set where HTML has a token for the field: `address-line1` for the one holding the street,
   * `address-line2` for floor and door together, `postal-code` and `address-level2` for the
   * postal code and city on their own.
   */
  autoComplete?: string;
}

export interface UseAddressFieldsResult<Values extends Record<string, string>> {
  /** Whether to show the fields: after a pick, a failed search or lookup, or `expand()`. */
  expanded: boolean;
  /**
   * Each field's text.
   * @remarks `Record<string, string>`
   * @fumadocsType `Record<string, string>`
   */
  values: Values;
  /** Props for the input that edits `name`: its `name`, `value`, `onChange` and `autoComplete`. */
  field(name: keyof Values & string): AddressFieldProps;
  /** Show the fields without a pick, so the address can be typed by hand. */
  expand(): void;
}

// HTML has tokens for an address line, a postal code and a city, but none for a lone street
// name, house number, floor or door, or for a postal code and city together.
function autoCompleteFor(parts: readonly AddressPart[]): string | undefined {
  const [first] = parts;
  const postal = parts.includes("postalCode") || parts.includes("city");
  if (first === "street") return postal ? undefined : "address-line1";
  if (first === "floor" && parts.includes("door")) return postal ? undefined : "address-line2";
  if (parts.length === 1 && first === "postalCode") return "postal-code";
  if (parts.length === 1 && first === "city") return "address-level2";
  return undefined;
}

/**
 * The fields of an `<AddressInput>`, for your own inputs. Pass the options made with
 * `addressInputOptions()` that the field has, so `field()` only takes their names. Other fields
 * than the field's own throw.
 *
 * ```tsx
 * const { expanded, field } = useAddressFields(delivery);
 * if (expanded) return <input {...field("floor")} />;
 * ```
 * @fumadocsType `(options: UseAddressAutosuggestOptions) => UseAddressFieldsResult`
 */
export function useAddressFields<Fields extends AddressFields>(
  options: AddressInputShape<SearchKind, Fields> & { fields: Fields },
): UseAddressFieldsResult<AddressFieldValues<Fields>> {
  const { store, state } = useCheckedContext("useAddressFields", options);
  const { fields } = options;
  return {
    expanded: state.expanded,
    // Checked against the field's own fields above, so its values have these names.
    values: state.fields as AddressFieldValues<Fields>,
    field: (name) => ({
      name,
      value: state.fields[name] ?? "",
      onChange: (event) => store.setField(name, event.target.value),
      autoComplete: autoCompleteFor(
        fields.fields.find((field) => field.name === name)?.parts ?? [],
      ),
    }),
    expand: store.expand,
  };
}

AddressInputRoot.displayName = "AddressInput";
Label.displayName = "AddressInput.Label";
Control.displayName = "AddressInput.Control";
Input.displayName = "AddressInput.Input";
Clear.displayName = "AddressInput.Clear";
Popup.displayName = "AddressInput.Popup";
Status.displayName = "AddressInput.Status";
Empty.displayName = "AddressInput.Empty";
List.displayName = "AddressInput.List";
Item.displayName = "AddressInput.Item";

// One export per part, so a Server Component gets a client reference for each.
// `index.ts` puts them together as `AddressInput`.
export {
  AddressInputRoot,
  Label as AddressInputLabel,
  Control as AddressInputControl,
  Input as AddressInputInput,
  Clear as AddressInputClear,
  Popup as AddressInputPopup,
  Status as AddressInputStatus,
  Empty as AddressInputEmpty,
  List as AddressInputList,
  Item as AddressInputItem,
};
