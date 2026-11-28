/**
 * Scenarios for `test/react.test.ts`, mounted in real Chrome one per page load
 * (`?scenario=<name>`). Requests are answered from recorded fixtures, so there is no network.
 */
import { mountScenarios } from "@repo/browser-test/page";
import { createClient } from "../../src/client/index.ts";
import {
  AddressInput,
  suggestionKey,
  useAddressAutosuggest,
  useAddressInput,
  type AddressInputProps,
} from "../../src/react/index.ts";
import type { FixtureName } from "../fixtures.ts";
import { fixtureFetch } from "../helpers.ts";

const streetFlow: FixtureName[] = [
  "search-vesterbrog",
  "search-vesterbrogade-street",
  "street-house-numbers",
];

function SelectionReadout() {
  const { state } = useAddressInput();
  return <output data-testid="selection">{state.selection?.details?.label ?? "none"}</output>;
}

function Field({
  fixtures,
  ...props
}: Omit<AddressInputProps, "client"> & { fixtures: FixtureName[] }) {
  return (
    <AddressInput
      client={createClient({ fetch: fixtureFetch(...fixtures) })}
      debounceMs={0}
      {...props}
    >
      <AddressInput.Label>Address</AddressInput.Label>
      <AddressInput.Control data-testid="control">
        <AddressInput.Input style={{ width: "20rem" }} />
        <AddressInput.Clear data-testid="clear">Clear</AddressInput.Clear>
      </AddressInput.Control>
      <AddressInput.Popup>
        <AddressInput.Empty>No addresses found.</AddressInput.Empty>
        <AddressInput.List>
          {(suggestion) => (
            <AddressInput.Item
              suggestion={suggestion}
              className={(state) => (state.highlighted ? "item is-highlighted" : "item")}
            />
          )}
        </AddressInput.List>
      </AddressInput.Popup>
      <SelectionReadout />
    </AddressInput>
  );
}

function CustomUi() {
  const { state, store, inputRef } = useAddressAutosuggest({
    client: createClient({ fetch: fixtureFetch(...streetFlow) }),
    debounceMs: 0,
  });
  return (
    <div>
      <input
        aria-label="Address"
        ref={inputRef}
        value={state.value}
        onChange={(event) => store.setInput(event.target.value)}
      />
      {state.suggestions.map((suggestion) => (
        <button
          key={suggestionKey(suggestion)}
          type="button"
          // Keep focus in the input, so the caret can move into the gap after the pick.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => void store.select(suggestion)}
        >
          {suggestion.label}
        </button>
      ))}
    </div>
  );
}

mountScenarios({
  field: () => <Field fixtures={streetFlow} />,
  "field-access-address": () => (
    <Field kind="accessAddress" fixtures={["search-access-vesterbrogade-28", "access-address"]} />
  ),
  "default-list": () => (
    <AddressInput
      client={createClient({ fetch: fixtureFetch("search-vesterbrog") })}
      debounceMs={0}
    >
      <AddressInput.Label>Address</AddressInput.Label>
      <AddressInput.Input />
      <AddressInput.Popup>
        <AddressInput.List />
      </AddressInput.Popup>
    </AddressInput>
  ),
  "part-outside-root": () => <AddressInput.Input />,
  "custom-ui": () => <CustomUi />,
});
