// antd 6 block for @repo/adressevaelger. Copy this file into your app.
// Needs: antd@6, @ant-design/icons@6, @repo/adressevaelger.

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
  type AutosuggestOptions,
  type Suggestion,
} from "@repo/adressevaelger/react";
import { AutoComplete, Flex, Spin, Typography } from "antd";
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

export interface AddressAutoCompleteProps extends Omit<AutosuggestOptions, "onSelect"> {
  /** The selected address id. Set by `Form.Item`; an id from `initialValues` prefills the field. */
  value?: string;
  /** Called with the id once an address is picked, and with `undefined` when the text is edited or cleared. */
  onChange?: (id: string | undefined, details?: Address | AccessAddress) => void;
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
      return "Road";
    case "streetNameNumber":
      return "Road and number";
    case "street":
      return `${suggestion.accessAddressCount} numbers`;
    case "accessAddress":
      return "Building";
    case "address":
      return null;
  }
}

export function AddressAutoComplete({
  value,
  onChange,
  id,
  placeholder = "Search for an address",
  disabled,
  status,
  className,
  style,
  ...options
}: AddressAutoCompleteProps) {
  const { state, store, inputRef } = useAddressAutosuggest(options);

  const byKey = useMemo(
    () => new Map(state.suggestions.map((suggestion) => [suggestionKey(suggestion), suggestion])),
    [state.suggestions],
  );

  // Keep the form value (an address id) and the picked address in sync, both ways.
  const selection = state.selection;
  const selectedId = selection?.status === "success" ? selection.details?.id : undefined;
  const reportedId = useRef<string | undefined>(undefined);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  useEffect(() => {
    if (value === reportedId.current) return;
    reportedId.current = value;
    if (value) void store.selectById(value);
    else store.clear();
  }, [value, store]);
  useEffect(() => {
    if (selectedId === reportedId.current || selection?.status === "loading") return;
    reportedId.current = selectedId;
    onChangeRef.current?.(selectedId, selection?.details ?? undefined);
  }, [selectedId, selection]);

  // antd asks to close the popup shortly after every pick (after a render, not in the same
  // tick); the store keeps it open while refining, so ignore that request.
  const pickedAt = useRef(0);

  const gapHint =
    state.slot && !state.slot.text
      ? state.slot.kind === "houseNumber"
        ? "Type the house number"
        : "Type floor and door, or pick one"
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
          "No addresses found"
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
