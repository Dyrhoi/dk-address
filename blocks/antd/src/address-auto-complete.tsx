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
  type AccessAddress,
  type Address,
  type AddressAutosuggest,
  type AddressFields,
  type AutosuggestOptions,
  type Suggestion,
} from "@dk-address/react";
import { AutoComplete, Flex, Form, Spin, Typography } from "antd";
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

export interface AddressAutoCompleteProps<
  Fields extends AddressFields = AddressFields,
> extends Omit<AutosuggestOptions<Fields>, "onSelect"> {
  /**
   * The selected address id. Set by `Form.Item`; an id from `initialValues` prefills the field.
   * With `fields`, the text in the field instead, like any other input.
   */
  value?: string;
  /**
   * Called with the id once an address is picked, and with `undefined` when the text is edited or
   * cleared. With `fields`, called with the text, plus the picked address's details while every
   * field still holds them.
   */
  onChange?: (value: string | undefined, details?: Address | AccessAddress) => void;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  status?: "error" | "warning";
  className?: string;
  style?: CSSProperties;
}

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

/**
 * With `fields`, keep the store's fields and the surrounding Form's fields of the same names in
 * step: a pick writes into the Form, and an edit in the Form reaches the store, which then drops
 * the picked address.
 */
function useFormFields(
  store: AddressAutosuggest,
  values: Record<string, string>,
  fields: AddressFields | undefined,
  searchField: string | undefined,
) {
  const form = Form.useFormInstance();
  // A definition written inline is a new object every render, so key the names by their text.
  const key = JSON.stringify(
    (fields?.fields ?? []).map((field) => field.name).filter((name) => name !== searchField),
  );
  const names = useMemo(() => JSON.parse(key) as string[], [key]);

  useEffect(() => {
    if (!form) return;
    const changed = names.filter((name) => (form.getFieldValue(name) ?? "") !== values[name]);
    if (changed.length > 0) {
      form.setFieldsValue(Object.fromEntries(changed.map((name) => [name, values[name]])));
    }
  }, [form, names, values]);

  const watched = Form.useWatch(
    (all: Record<string, unknown>) => Object.fromEntries(names.map((name) => [name, all[name]])),
    form,
  );
  // Forward only what changed in the Form since last time: right after a pick, the Form still
  // holds the old values for a render.
  const previous = useRef(watched);
  useEffect(() => {
    const before = previous.current;
    previous.current = watched;
    if (!watched) return;
    for (const name of names) {
      const next = watched[name];
      if (next !== before?.[name]) store.setField(name, typeof next === "string" ? next : "");
    }
  }, [watched, names, store]);
}

export function AddressAutoComplete<Fields extends AddressFields = AddressFields>({
  value,
  onChange,
  id,
  placeholder = "Søg efter en adresse",
  disabled,
  status,
  className,
  style,
  ...options
}: AddressAutoCompleteProps<Fields>) {
  const { state, store, inputRef } = useAddressAutosuggest(options);
  const split = options.fields !== undefined;

  const byKey = useMemo(
    () => new Map(state.suggestions.map((suggestion) => [suggestionKey(suggestion), suggestion])),
    [state.suggestions],
  );

  const selection = state.selection;
  const details = selection?.status === "success" ? (selection.details ?? undefined) : undefined;
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // Without fields, the form value is the address id; keep it and the picked address in sync.
  const reportedId = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (split || value === reportedId.current) return;
    reportedId.current = value;
    if (value) void store.selectById(value);
    else store.clear();
  }, [split, value, store]);
  useEffect(() => {
    if (split || details?.id === reportedId.current || selection?.status === "loading") return;
    reportedId.current = details?.id;
    onChangeRef.current?.(details?.id, details);
  }, [split, details, selection]);

  // With fields, the form value is the text, like any other input. Starting from the current
  // text means mounting reports nothing, so `required` doesn't fire before anyone types.
  const reported = useRef({ text: state.value, details });
  useEffect(() => {
    if (!split || (reported.current.text === state.value && reported.current.details === details)) {
      return;
    }
    reported.current = { text: state.value, details };
    onChangeRef.current?.(state.value, details);
  }, [split, state.value, details]);
  useEffect(() => {
    const text = value ?? "";
    if (!split || text === reported.current.text) return;
    reported.current = { text, details: undefined };
    if (!text) {
      store.clear();
      return;
    }
    store.setInput(text);
    store.setOpen(false);
  }, [split, value, store]);
  useFormFields(store, state.fields, options.fields, options.searchField);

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
      showSearch={{ filterOption: false, onSearch: (text) => store.setInput(text) }}
      onSelect={(key: string) => {
        pickedAt.current = performance.now();
        const suggestion = byKey.get(key);
        if (suggestion) void store.select(suggestion);
      }}
      onOpenChange={(open) => {
        if (!open && performance.now() - pickedAt.current < 500) return;
        store.setOpen(open);
      }}
      onClear={() => store.clear()}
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
