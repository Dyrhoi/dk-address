// antd 6 block for @dk-address/react. Copy this file into your app.
// Needs: antd@6, @ant-design/icons@6, @dk-address/react.

import {
  AimOutlined,
  BankOutlined,
  EnvironmentOutlined,
  HomeOutlined,
  NumberOutlined,
} from "@ant-design/icons";
import {
  suggestionKey,
  useAddressAutosuggest,
  type AddressFields,
  type AutosuggestOptions,
  type SearchKind,
  type Selection,
  type Suggestion,
} from "@dk-address/react";
import { AutoComplete, Flex, Form, Spin, Typography } from "antd";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/** The block's own props, beside the options it passes to `useAddressAutosuggest`. */
export interface AddressAutoCompleteOwnProps<Kind extends SearchKind = SearchKind> {
  /**
   * The picked address's id, set by `Form.Item`: an id from `initialValues` or `setFieldsValue`
   * fills in the field. With `fields`, the text instead, like any other input.
   */
  value?: string;
  /**
   * Called with the id once an address is picked, and with `undefined` when the text is edited or
   * cleared. With `fields`, called with the text.
   */
  onChange?: (value: string | undefined) => void;
  /** Called when the picked address's id changes, with `""` once it's edited. Use it with `fields`. */
  onAddressIdChange?(id: string, selection: Selection<Kind> | null): void;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  status?: "error" | "warning";
  className?: string;
  style?: CSSProperties;
}

/** Typed by `kind` and `fields`, like `useAddressAutosuggest`'s options. */
export type AddressAutoCompleteProps<
  Kind extends SearchKind = SearchKind,
  Fields extends AddressFields = AddressFields,
> = AutosuggestOptions<Kind, Fields> & AddressAutoCompleteOwnProps<Kind>;

const icons: Record<Suggestion["type"], ReactNode> = {
  streetName: <AimOutlined />,
  streetNameNumber: <NumberOutlined />,
  street: <EnvironmentOutlined />,
  accessAddress: <BankOutlined />,
  address: <HomeOutlined />,
};

function hint(suggestion: Suggestion): string | null {
  switch (suggestion.type) {
    case "streetName":
      return "Vej";
    case "streetNameNumber":
      return "Vej og nummer";
    case "street":
      return `${suggestion.accessAddressCount} numre`;
    case "accessAddress":
      return "Husnummer";
    case "address":
      return null;
  }
}

export function AddressAutoComplete<
  Kind extends SearchKind = "address",
  Fields extends AddressFields = AddressFields,
>({
  value,
  onChange,
  onAddressIdChange,
  onSelect,
  id,
  placeholder = "Søg efter en adresse",
  disabled,
  status,
  className,
  style,
  ...options
}: AddressAutoCompleteProps<Kind, Fields>) {
  const form = Form.useFormInstance();
  const split = options.fields !== undefined;

  const { state, store, inputRef } = useAddressAutosuggest<Kind, Fields>({
    ...options,
    // Without fields, the Form's value is the address id.
    addressId: split ? undefined : (value ?? ""),
    onAddressIdChange: (addressId, selection) => {
      if (!split && addressId !== (value ?? "")) onChange?.(addressId || undefined);
      onAddressIdChange?.(addressId, selection);
    },
    onSelect: (selection) => {
      if (split) writeToForm();
      onSelect?.(selection);
    },
  });

  // With fields, the Form holds the text and the other fields. A pick or a clear writes them.
  const writeToForm = () => {
    const { value: text, fields } = store.getState();
    onChange?.(text);
    const others = Object.entries(fields).filter(([name]) => name !== options.searchField);
    form?.setFieldsValue(Object.fromEntries(others));
  };

  // A Form reset or `setFieldsValue` changes the text from outside.
  useEffect(() => {
    const text = value ?? "";
    if (!split || text === store.getState().value) return;
    if (!text) {
      store.clear();
      return;
    }
    store.setInput(text);
    store.setOpen(false);
  }, [split, value, store]);

  // An edit in one of the Form's other fields reaches the store, which then drops the pick.
  const names = Object.keys(state.fields).filter((name) => name !== options.searchField);
  const edited = Form.useWatch(
    (all: Record<string, unknown>) => names.map((name) => all[name]),
    form,
  );
  useEffect(() => {
    if (!split || !form) return;
    for (const name of Object.keys(store.getState().fields)) {
      if (name === options.searchField) continue;
      const next: unknown = form.getFieldValue(name);
      store.setField(name, typeof next === "string" ? next : "");
    }
  }, [split, form, edited, store, options.searchField]);

  // antd asks to close the popup shortly after every pick (after a render, not in the same
  // tick); the store keeps it open while refining, so ignore that request.
  const pickedAt = useRef(0);

  const gapHint =
    state.slot && !state.slot.text
      ? state.slot.kind === "houseNumber"
        ? "Skriv husnummeret"
        : "Skriv etage og dør, eller vælg en"
      : null;

  return (
    <AutoComplete
      id={id}
      ref={(select) => {
        inputRef.current = select?.nativeElement.querySelector("input") ?? null;
      }}
      className={className}
      style={style}
      status={status}
      disabled={disabled}
      placeholder={placeholder}
      prefix={<EnvironmentOutlined />}
      allowClear
      defaultActiveFirstOption
      value={state.value}
      open={state.open && (state.suggestions.length > 0 || state.status !== "idle")}
      showSearch={{
        filterOption: false,
        onSearch: (text) => {
          store.setInput(text);
          if (split) onChange?.(text);
        },
      }}
      onSelect={(key: string) => {
        pickedAt.current = performance.now();
        const suggestion = state.suggestions.find((s) => suggestionKey(s) === key);
        if (!suggestion) return;
        void store.select(suggestion);
        if (split) onChange?.(store.getState().value);
      }}
      onOpenChange={(open) => {
        if (!open && performance.now() - pickedAt.current < 500) return;
        store.setOpen(open);
      }}
      onClear={() => {
        store.clear();
        if (split) writeToForm();
      }}
      options={state.suggestions.map((suggestion) => ({
        value: suggestionKey(suggestion),
        label: (
          <Flex align="center" gap={8}>
            <Typography.Text type="secondary">{icons[suggestion.type]}</Typography.Text>
            <span style={{ flex: 1 }}>{suggestion.label}</span>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {hint(suggestion)}
            </Typography.Text>
          </Flex>
        ),
      }))}
      notFoundContent={
        state.status === "loading" ? (
          <Spin size="small" />
        ) : state.value ? (
          "Ingen adresser fundet"
        ) : null
      }
      popupRender={(menu) => (
        <>
          {gapHint && (
            <Typography.Text
              type="secondary"
              style={{ display: "block", padding: "4px 12px", fontSize: 12 }}
            >
              {gapHint}
            </Typography.Text>
          )}
          {menu}
        </>
      )}
    />
  );
}
