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
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import { suggestionKey, type Suggestion } from "@dk-address/client";
import type {
  AddressAutosuggest,
  AutosuggestOptions,
  AutosuggestState,
  Selection,
} from "@dk-address/core";
import { useAddressAutosuggest } from "./use-address-autosuggest.ts";

// ui-sdk's Autocomplete does the combobox ARIA, keyboard, focus and popup positioning.
// It is an implementation detail: the parts below are the public API.

interface AddressInputContextValue {
  store: AddressAutosuggest;
  state: AutosuggestState;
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

function isListShown(state: AutosuggestState): boolean {
  return state.open && state.status !== "idle";
}

export interface AddressInputProps extends AutosuggestOptions {
  children?: ReactNode;
  /** The name the text submits under in a form. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  /** Highlight the first suggestion while typing, so Enter picks it. */
  autoHighlight?: boolean;
  /** Arrow keys wrap from the last suggestion to the first. */
  loop?: boolean;
}

function AddressInputRoot({
  children,
  name,
  required,
  disabled,
  readOnly,
  autoHighlight,
  loop,
  ...options
}: AddressInputProps) {
  const { store, state, inputRef } = useAddressAutosuggest(options);

  const byKey = useMemo(
    () => new Map(state.suggestions.map((suggestion) => [suggestionKey(suggestion), suggestion])),
    [state.suggestions],
  );
  const [control, setControl] = useState<HTMLElement | null>(null);
  const context = useMemo(
    () => ({ store, state, inputRef, control, setControl }),
    [store, state, inputRef, control],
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
        name={name}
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
            store.clear();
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
            // When a pick's label equals the current text, ui-sdk skips the text change and
            // the pick only shows up here, so fall back to the highlighted suggestion.
            const highlighted = highlightedRef.current;
            queueMicrotask(() => {
              if (!pickHandledRef.current) pick(highlighted);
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
  suggestion: Suggestion;
};

/**
 * One suggestion. Shows its label unless you pass children. Has `data-type` with the
 * suggestion's type and `data-highlighted` while highlighted.
 */
function Item({ suggestion, children, ...props }: AddressInputItemProps) {
  useAddressInputContext("Item");
  return (
    <AutocompleteItem
      data-type={suggestion.type}
      {...props}
      value={suggestionKey(suggestion)}
      label={suggestion.label}
    >
      {children ?? suggestion.label}
    </AutocompleteItem>
  );
}

export interface UseAddressInputResult {
  state: AutosuggestState;
  select(suggestion: Suggestion): Promise<void>;
  /** Prefill from a stored id. */
  selectById(id: string): Promise<Selection | null>;
  clear(): void;
}

/** Read the state and act on it from anywhere inside `<AddressInput>`. */
export function useAddressInput(): UseAddressInputResult {
  const { store, state } = useAddressInputContext("useAddressInput");
  return { state, select: store.select, selectById: store.selectById, clear: store.clear };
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

/**
 * Headless address autosuggest for KDS Adressevælger. Every part takes `className` and
 * `style` (plain, or a function of the part's state) and its element's props.
 *
 * ```tsx
 * <AddressInput onSelect={(selection) => save(selection.details)}>
 *   <AddressInput.Label>Address</AddressInput.Label>
 *   <AddressInput.Control>
 *     <AddressInput.Input />
 *     <AddressInput.Clear>×</AddressInput.Clear>
 *   </AddressInput.Control>
 *   <AddressInput.Popup>
 *     <AddressInput.Empty>No addresses found.</AddressInput.Empty>
 *     <AddressInput.List />
 *   </AddressInput.Popup>
 * </AddressInput>
 * ```
 */
export const AddressInput = Object.assign(AddressInputRoot, {
  Label,
  Control,
  Input,
  Clear,
  Popup,
  Status,
  Empty,
  List,
  Item,
});
