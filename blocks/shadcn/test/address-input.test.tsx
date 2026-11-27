import { afterEach, describe, expect, test } from "bun:test";
import { createClient } from "@repo/adressevaelger/client";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
// The library's recorded KDS responses, so tests never hit the real API.
import { fixtureFetch } from "../../../packages/adressevaelger/test/helpers.ts";
import {
  AddressInput,
  AddressInputClear,
  AddressInputContent,
  AddressInputControl,
  AddressInputEmpty,
  AddressInputHint,
  AddressInputInput,
  AddressInputLabel,
  AddressInputList,
} from "../src/components/ui/address-input.tsx";

afterEach(cleanup);

function renderField(inputClassName?: string) {
  const client = createClient({
    fetch: fixtureFetch("search-vesterbrog", "search-vesterbrogade-street", "street-house-numbers"),
  });
  render(
    <AddressInput client={client} debounceMs={0}>
      <AddressInputLabel>Address</AddressInputLabel>
      <AddressInputControl data-testid="control">
        <AddressInputInput className={inputClassName} />
        <AddressInputClear />
      </AddressInputControl>
      <AddressInputHint />
      <AddressInputContent>
        <AddressInputEmpty />
        <AddressInputList />
      </AddressInputContent>
    </AddressInput>,
  );
  const input = screen.getByRole("combobox", { name: "Address" }) as HTMLInputElement;
  input.focus();
  return input;
}

describe("shadcn/ui AddressInput", () => {
  test("renders styled suggestions with an icon per type", async () => {
    const input = renderField();
    fireEvent.change(input, { target: { value: "Vesterbrog" } });
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(33));
    const [first] = screen.getAllByRole("option");
    expect(first!.className).toContain("data-[highlighted]:bg-accent");
    expect(first!.querySelector("svg")).not.toBeNull();
    expect(first!.textContent).toBe("Vesterbrogade 1620 København V");
  });

  test("picking a street moves the caret into the gap and shows the hint", async () => {
    const input = renderField();
    fireEvent.change(input, { target: { value: "Vesterbrog" } });
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(33));
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(input.value).toBe("Vesterbrogade , 1620 København V"));
    await waitFor(() => expect(input.selectionStart).toBe(14));
    expect(screen.getByText("Type the house number.")).toBeDefined();
  });

  test("merges your className over the defaults", () => {
    const input = renderField("text-lg");
    expect(input.className).toContain("text-lg");
    expect(input.className).not.toContain("text-base");
  });

  test("shows a named clear button once there is text", async () => {
    const input = renderField();
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    fireEvent.change(input, { target: { value: "Vesterbrog" } });
    fireEvent.click(await screen.findByRole("button", { name: "Clear" }));
    await waitFor(() => expect(input.value).toBe(""));
  });
});
