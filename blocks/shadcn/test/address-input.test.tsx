/**
 * Runs in real Chrome through Vitest browser mode, with the block's real stylesheet, so tests
 * see Tailwind's output and not just class names. Requests are answered from recorded fixtures.
 */
import "../src/styles.css";
import { createClient } from "@repo/adressevaelger/client";
import { describe, expect, test } from "vitest";
import { userEvent, type Locator } from "vitest/browser";
import { render } from "vitest-browser-react";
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

function Field({ inputClassName }: { inputClassName?: string }) {
  const client = createClient({
    fetch: fixtureFetch("search-vesterbrog", "search-vesterbrogade-street", "street-house-numbers"),
  });
  return (
    <div style={{ width: "24rem", padding: "1rem" }}>
      <AddressInput client={client} debounceMs={0}>
        <AddressInputLabel>Address</AddressInputLabel>
        <AddressInputControl>
          <AddressInputInput className={inputClassName} />
          <AddressInputClear />
        </AddressInputControl>
        <AddressInputHint />
        <AddressInputContent>
          <AddressInputEmpty />
          <AddressInputList />
        </AddressInputContent>
      </AddressInput>
    </div>
  );
}

async function enter(field: Locator, text: string) {
  await field.click();
  await field.fill(text);
}

const caret = (field: Locator) => (field.element() as HTMLInputElement).selectionStart;
const background = (locator: Locator) => getComputedStyle(locator.element()).backgroundColor;
const transparent = "rgba(0, 0, 0, 0)";

describe("shadcn/ui AddressInput", () => {
  test("renders styled suggestions with an icon per type", async () => {
    const screen = await render(<Field />);
    const options = screen.getByRole("option");
    await enter(screen.getByRole("combobox", { name: "Address" }), "Vesterbrog");
    await expect.poll(() => options.elements()).toHaveLength(33);
    const first = options.first();
    await expect.element(first).toHaveTextContent("Vesterbrogade 1620 København V");
    expect(first.element().querySelectorAll("svg")).toHaveLength(1);

    // Tailwind's data-[highlighted]:bg-accent, as the browser paints it.
    expect(background(first)).toBe(transparent);
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(() => background(first)).not.toBe(transparent);
  });

  test("picking a street moves the caret into the gap and shows the hint", async () => {
    const screen = await render(<Field />);
    const input = screen.getByRole("combobox", { name: "Address" });
    await enter(input, "Vesterbrog");
    await expect.poll(() => screen.getByRole("option").elements()).toHaveLength(33);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.element(input).toHaveValue("Vesterbrogade , 1620 København V");
    await expect.poll(() => caret(input)).toBe(14);
    await expect.element(screen.getByText("Type the house number.")).toBeVisible();
  });

  test("merges your className over the defaults", async () => {
    const screen = await render(<Field inputClassName="text-lg" />);
    const input = screen.getByRole("combobox", { name: "Address" });
    await expect.element(input).toHaveClass("text-lg");
    await expect.element(input).not.toHaveClass("text-base");
  });

  test("shows a named clear button once there is text", async () => {
    const screen = await render(<Field />);
    const input = screen.getByRole("combobox", { name: "Address" });
    const clear = screen.getByRole("button", { name: "Clear" });
    await expect.element(clear).not.toBeInTheDocument();
    await enter(input, "Vesterbrog");
    await expect.element(clear).toBeVisible();
    await clear.click();
    await expect.element(input).toHaveValue("");
  });
});
