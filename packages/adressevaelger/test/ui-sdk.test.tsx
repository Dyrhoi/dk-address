import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createClient } from "../src/client/index.ts";
import { AddressAutocomplete } from "../src/ui-sdk/index.ts";
import { fixtureFetch } from "./helpers.ts";

afterEach(cleanup);

function renderField() {
  const client = createClient({
    fetch: fixtureFetch("search-vesterbrog", "search-vesterbrogade-street", "street-house-numbers"),
  });
  render(<AddressAutocomplete label="Address" client={client} debounceMs={0} />);
  const input = screen.getByRole("combobox", { name: "Address" }) as HTMLInputElement;
  input.focus();
  return input;
}

describe("AddressAutocomplete (ui-sdk)", () => {
  test("shows KDS suggestions as options", async () => {
    const input = renderField();
    fireEvent.change(input, { target: { value: "Vesterbrog" } });
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(33));
    expect(screen.getAllByRole("option")[0]!.textContent).toBe("Vesterbrogade 1620 København V");
  });

  test("picking a street keeps the list open with the caret in the house-number gap", async () => {
    const input = renderField();
    fireEvent.change(input, { target: { value: "Vesterbrog" } });
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(33));
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(input.value).toBe("Vesterbrogade , 1620 København V"));
    await waitFor(() => expect(input.selectionStart).toBe(14));
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(100));
  });
});
