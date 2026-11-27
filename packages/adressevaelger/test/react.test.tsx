import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createClient } from "../src/client/index.ts";
import {
  AddressInput,
  suggestionKey,
  useAddressAutosuggest,
  useAddressInput,
  type AddressInputProps,
} from "../src/react/index.ts";
import { fixtureFetch } from "./helpers.ts";

afterEach(cleanup);

const streetFlow = ["search-vesterbrog", "search-vesterbrogade-street", "street-house-numbers"];

function SelectionReadout() {
  const { state } = useAddressInput();
  return <output data-testid="selection">{state.selection?.details?.label ?? "none"}</output>;
}

function Field({ fixtures, ...props }: Omit<AddressInputProps, "client"> & { fixtures: string[] }) {
  return (
    <AddressInput
      client={createClient({ fetch: fixtureFetch(...fixtures) })}
      debounceMs={0}
      {...props}
    >
      <AddressInput.Label>Address</AddressInput.Label>
      <AddressInput.Control data-testid="control">
        <AddressInput.Input style={{ width: "20rem" }} />
        <AddressInput.Clear>Clear</AddressInput.Clear>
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

function renderField(props: Partial<Parameters<typeof Field>[0]> = {}) {
  render(<Field fixtures={streetFlow} {...props} />);
  const input = screen.getByRole("combobox", { name: "Address" }) as HTMLInputElement;
  input.focus();
  return input;
}

async function typeAndWait(input: HTMLInputElement, text: string, options: number) {
  fireEvent.change(input, { target: { value: text } });
  await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(options));
}

describe("AddressInput", () => {
  test("shows suggestions as options with their type", async () => {
    const input = renderField();
    await typeAndWait(input, "Vesterbrog", 33);
    const [first] = screen.getAllByRole("option");
    expect(first!.textContent).toBe("Vesterbrogade 1620 København V");
    expect(first!.getAttribute("data-type")).toBe("street");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByTestId("control").hasAttribute("data-open")).toBe(true);
  });

  test("picking a street keeps the list open with the caret in the house-number gap", async () => {
    const input = renderField();
    await typeAndWait(input, "Vesterbrog", 33);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(input.value).toBe("Vesterbrogade , 1620 København V"));
    await waitFor(() => expect(input.selectionStart).toBe(14));
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(100));
  });

  test("clicking a suggestion picks it and keeps focus in the input", async () => {
    const input = renderField();
    await typeAndWait(input, "Vesterbrog", 33);
    const [first] = screen.getAllByRole("option");
    fireEvent.pointerDown(first!);
    fireEvent.mouseDown(first!);
    fireEvent.pointerUp(first!);
    fireEvent.mouseUp(first!);
    fireEvent.click(first!);
    await waitFor(() => expect(input.value).toBe("Vesterbrogade , 1620 København V"));
    expect(document.activeElement).toBe(input);
  });

  test("passes className and style through, with className as a function of state", async () => {
    const input = renderField();
    expect(input.style.width).toBe("20rem");
    await typeAndWait(input, "Vesterbrog", 33);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    await waitFor(() =>
      expect(screen.getAllByRole("option")[0]!.className).toBe("item is-highlighted"),
    );
    expect(screen.getAllByRole("option")[1]!.className).toBe("item");
  });

  test("renders one Item per suggestion when List has no children", async () => {
    render(
      <AddressInput
        client={createClient({ fetch: fixtureFetch("search-vesterbrog") })}
        debounceMs={0}
      >
        <AddressInput.Label>Address</AddressInput.Label>
        <AddressInput.Input />
        <AddressInput.Popup>
          <AddressInput.List />
        </AddressInput.Popup>
      </AddressInput>,
    );
    const input = screen.getByRole("combobox", { name: "Address" }) as HTMLInputElement;
    input.focus();
    await typeAndWait(input, "Vesterbrog", 33);
  });

  test("finishes on a house number when searching access addresses", async () => {
    const input = renderField({
      kind: "accessAddress",
      fixtures: ["search-access-vesterbrogade-28", "access-address"],
    });
    await typeAndWait(input, "Vesterbrogade 28, 1620 København V", 1);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() =>
      expect(screen.getByTestId("selection").textContent).toBe(
        "Vesterbrogade 28, 1620 København V",
      ),
    );
    expect(input.getAttribute("aria-expanded")).toBe("false");
  });

  test("Clear empties the field", async () => {
    const input = renderField();
    await typeAndWait(input, "Vesterbrog", 33);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(input.value).toBe(""));
  });

  test("parts outside AddressInput explain what is wrong", () => {
    const originalError = console.error;
    console.error = () => {};
    try {
      expect(() => render(<AddressInput.Input />)).toThrow(
        "<AddressInput.Input> must be inside <AddressInput>",
      );
    } finally {
      console.error = originalError;
    }
  });
});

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
          onClick={() => void store.select(suggestion)}
        >
          {suggestion.label}
        </button>
      ))}
    </div>
  );
}

describe("useAddressAutosuggest", () => {
  test("drives any input and moves its caret after a pick", async () => {
    render(<CustomUi />);
    const input = screen.getByRole("textbox", { name: "Address" }) as HTMLInputElement;
    input.focus();
    fireEvent.change(input, { target: { value: "Vesterbrog" } });
    const street = await screen.findByRole("button", { name: "Vesterbrogade 1620 København V" });
    fireEvent.click(street);
    input.focus();
    await waitFor(() => expect(input.value).toBe("Vesterbrogade , 1620 København V"));
    await waitFor(() => expect(input.selectionStart).toBe(14));
  });
});
