import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createClient } from "../src/client/index.ts";
import {
  suggestionKey,
  useAddressAutosuggest,
  type UseAddressAutosuggestOptions,
} from "../src/react/index.ts";
import { fixtureFetch } from "./helpers.ts";

afterEach(cleanup);

function AddressField(props: UseAddressAutosuggestOptions) {
  const { getLabelProps, getInputProps, getListboxProps, getOptionProps, isOpen, state } =
    useAddressAutosuggest(props);
  return (
    <div>
      {/* getLabelProps adds htmlFor, which the linter cannot see through the spread. */}
      {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
      <label {...getLabelProps()}>Address</label>
      <input {...getInputProps()} />
      {isOpen && (
        <ul {...getListboxProps()}>
          {state.suggestions.map((suggestion, index) => (
            <li key={suggestionKey(suggestion)} {...getOptionProps({ index })}>
              {suggestion.label}
            </li>
          ))}
        </ul>
      )}
      <output>{state.selection?.status ?? "none"}</output>
    </div>
  );
}

function renderField() {
  const client = createClient({
    fetch: fixtureFetch("search-vesterbrog", "search-vesterbrogade-street", "street-house-numbers"),
  });
  render(<AddressField client={client} debounceMs={0} />);
  const input = screen.getByRole("combobox", { name: "Address" }) as HTMLInputElement;
  input.focus();
  return input;
}

describe("useAddressAutosuggest", () => {
  test("wires combobox ARIA to the listbox", async () => {
    const input = renderField();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    fireEvent.change(input, { target: { value: "Vesterbrog" } });
    const listbox = await screen.findByRole("listbox");
    expect(screen.getAllByRole("option")).toHaveLength(33);
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.getAttribute("aria-controls")).toBe(listbox.id);
    expect(input.getAttribute("aria-autocomplete")).toBe("list");
  });

  test("ArrowDown + Enter on a street leaves the caret in the house-number gap", async () => {
    const input = renderField();
    fireEvent.change(input, { target: { value: "Vesterbrog" } });
    await screen.findByRole("listbox");

    fireEvent.keyDown(input, { key: "ArrowDown" });
    const [first] = screen.getAllByRole("option");
    expect(input.getAttribute("aria-activedescendant")).toBe(first!.id);
    expect(first!.getAttribute("aria-selected")).toBe("true");

    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(input.value).toBe("Vesterbrogade , 1620 København V"));
    expect(input.selectionStart).toBe(14);
    expect(input.selectionEnd).toBe(14);
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(100));
  });

  test("clicking an option picks it and keeps focus in the input", async () => {
    const input = renderField();
    fireEvent.change(input, { target: { value: "Vesterbrog" } });
    const [first] = await screen.findAllByRole("option");
    fireEvent.mouseDown(first!);
    fireEvent.click(first!);
    await waitFor(() => expect(input.value).toBe("Vesterbrogade , 1620 København V"));
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(14);
  });

  test("Escape closes the list, then clears the input", async () => {
    const input = renderField();
    fireEvent.change(input, { target: { value: "Vesterbrog" } });
    await screen.findByRole("listbox");
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.value).toBe("");
  });
});
