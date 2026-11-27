import {
  useCallback,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type Ref,
} from "react";
import type { Suggestion } from "../client/types.ts";
import type {
  AddressAutosuggest,
  AutosuggestOptions,
  AutosuggestState,
  Selection,
} from "../core/store.ts";
import { useAutosuggestStore, useCaretPlacement } from "./use-autosuggest-store.ts";

export interface UseAddressAutosuggestOptions extends AutosuggestOptions {
  /** Highlight the first suggestion whenever the list changes, so Enter picks it. Defaults to false. */
  autoHighlight?: boolean;
}

type LabelProps = ComponentPropsWithRef<"label">;
type InputProps = ComponentPropsWithRef<"input">;
type ListboxProps = ComponentPropsWithRef<"ul">;
type OptionProps = ComponentPropsWithRef<"li">;

export interface UseAddressAutosuggestResult {
  state: AutosuggestState;
  /** `state.open` and at least one suggestion. */
  isOpen: boolean;
  /** Index into `state.suggestions`, or -1. */
  highlightedIndex: number;
  /** The underlying framework-free store. */
  store: AddressAutosuggest;
  getLabelProps<P extends LabelProps>(props?: P): P & LabelProps;
  getInputProps<P extends InputProps>(props?: P): P & InputProps;
  getListboxProps<P extends ListboxProps>(props?: P): P & ListboxProps;
  getOptionProps<P extends OptionProps>(props: P & { index: number }): P & OptionProps;
  select(suggestion: Suggestion): Promise<void>;
  selectById(id: string): Promise<Selection | null>;
  clear(): void;
}

function assignRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (typeof ref === "function") ref(value);
  else if (ref) ref.current = value;
}

/**
 * Headless address autosuggest for KDS Adressevælger. Wire the prop getters to your own
 * label, input, listbox and options; the hook handles combobox ARIA, the keyboard, and
 * moving the caret into the gap after a pick.
 */
export function useAddressAutosuggest(
  options: UseAddressAutosuggestOptions = {},
): UseAddressAutosuggestResult {
  const { autoHighlight = false, ...storeOptions } = options;
  const { store, state } = useAutosuggestStore(storeOptions);
  const isOpen = state.open && state.suggestions.length > 0;

  // The highlight belongs to one suggestion list and resets when the list changes.
  const [highlight, setHighlight] = useState<{ list: readonly Suggestion[]; index: number }>({
    list: state.suggestions,
    index: -1,
  });
  const highlightedIndex =
    highlight.list === state.suggestions
      ? highlight.index
      : autoHighlight && state.suggestions.length > 0
        ? 0
        : -1;
  const highlightIndex = useCallback(
    (index: number) => setHighlight({ list: store.getState().suggestions, index }),
    [store],
  );

  const inputRef = useRef<HTMLInputElement | null>(null);
  const userInputRef = useRef<Ref<HTMLInputElement> | undefined>(undefined);
  const setInputNode = useCallback((node: HTMLInputElement | null) => {
    inputRef.current = node;
    assignRef(userInputRef.current, node);
  }, []);

  useCaretPlacement(inputRef, state.caret, state.value);

  const baseId = useId();
  const labelId = `${baseId}label`;
  const inputId = `${baseId}input`;
  const listboxId = `${baseId}listbox`;
  const optionId = (index: number) => `${baseId}option-${index}`;

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    const { suggestions, value } = store.getState();
    const count = suggestions.length;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        if (count === 0) return;
        event.preventDefault();
        const down = event.key === "ArrowDown";
        if (!isOpen) {
          store.setOpen(true);
          highlightIndex(down ? 0 : count - 1);
          return;
        }
        const next =
          highlightedIndex < 0
            ? down
              ? 0
              : count - 1
            : (highlightedIndex + (down ? 1 : -1) + count) % count;
        highlightIndex(next);
        return;
      }
      case "Enter": {
        const suggestion = isOpen ? suggestions[highlightedIndex] : undefined;
        if (!suggestion) return;
        event.preventDefault();
        void store.select(suggestion);
        return;
      }
      case "Escape": {
        if (isOpen) {
          event.preventDefault();
          store.setOpen(false);
        } else if (value) {
          event.preventDefault();
          store.clear();
        }
        return;
      }
    }
  }

  return {
    state,
    isOpen,
    highlightedIndex,
    store,
    select: store.select,
    selectById: store.selectById,
    clear: store.clear,

    getLabelProps(props) {
      return { ...props, id: labelId, htmlFor: inputId } as never;
    },

    getInputProps(props) {
      const user = (props ?? {}) as InputProps;
      userInputRef.current = user.ref;
      return {
        ...user,
        id: inputId,
        ref: setInputNode,
        type: user.type ?? "text",
        role: "combobox",
        value: state.value,
        autoComplete: "off",
        spellCheck: false,
        "aria-autocomplete": "list",
        "aria-expanded": isOpen,
        "aria-controls": listboxId,
        "aria-activedescendant":
          isOpen && highlightedIndex >= 0 ? optionId(highlightedIndex) : undefined,
        onChange(event) {
          user.onChange?.(event);
          if (!event.defaultPrevented) store.setInput(event.currentTarget.value);
        },
        onKeyDown(event) {
          user.onKeyDown?.(event);
          if (!event.defaultPrevented) handleKeyDown(event);
        },
        onFocus(event) {
          user.onFocus?.(event);
          const current = store.getState();
          if (current.suggestions.length > 0 && !current.selection) store.setOpen(true);
        },
        onBlur(event) {
          user.onBlur?.(event);
          store.setOpen(false);
        },
      } satisfies InputProps as never;
    },

    getListboxProps(props) {
      const user = (props ?? {}) as ListboxProps;
      return {
        ...user,
        id: listboxId,
        role: "listbox",
        "aria-labelledby": labelId,
        onMouseDown(event) {
          user.onMouseDown?.(event);
          // Keep focus (and the caret) in the input when clicking the list.
          event.preventDefault();
        },
      } satisfies ListboxProps as never;
    },

    getOptionProps({ index, ...props }) {
      const user = props as OptionProps;
      const highlighted = index === highlightedIndex;
      return {
        ...user,
        id: optionId(index),
        role: "option",
        "aria-selected": highlighted,
        "data-highlighted": highlighted ? "" : undefined,
        onMouseDown(event) {
          user.onMouseDown?.(event);
          event.preventDefault();
        },
        onMouseMove(event) {
          user.onMouseMove?.(event);
          if (!highlighted) highlightIndex(index);
        },
        onClick(event) {
          user.onClick?.(event);
          const suggestion = store.getState().suggestions[index];
          if (suggestion && !event.defaultPrevented) void store.select(suggestion);
        },
      } as OptionProps as never;
    },
  };
}
