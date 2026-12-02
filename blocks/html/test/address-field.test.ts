/**
 * The block's three files, as people copy them, in real Chrome through Vitest browser mode.
 * Requests are answered from recorded fixtures, so tests never hit the real API.
 */
import "@dk-address/web";
import "../src/address-field.css";
import "../src/address-field.js";
import markup from "../src/address-field.html?raw";
import { createClient } from "@dk-address/client";
import { fixtureFetch, type FixtureName } from "@repo/kds-fixtures";
import { afterEach, expect, test } from "vitest";
import { page, userEvent, type Locator } from "vitest/browser";

const addressId = "0a3f50a1-919f-32b8-e044-0003ba298018";

/** The block's markup in a form, with its client answering from `fixtures`, set before it connects. */
function mount(fixtures: FixtureName[]) {
  const template = document.createElement("template");
  template.innerHTML = `<form>${markup}</form>`;
  const field = template.content.querySelector("dk-address")!;
  field.setAttribute("debounce-ms", "0");
  field.client = createClient({ fetch: fixtureFetch(...fixtures) });
  document.body.replaceChildren(template.content);
}

const input = () => page.getByRole("combobox", { name: "Adresse" });
const options = () => page.getByRole("option");
const hint = () => document.querySelector(".address-field-hint")!;

async function enter(field: Locator, text: string) {
  await field.click();
  await field.fill(text);
}

afterEach(() => {
  document.body.replaceChildren();
});

test("names the field, and tells screen readers how many suggestions came back", async () => {
  mount(["search-vesterbrog"]);
  await enter(input(), "Vesterbrog");
  await expect.poll(() => options().elements()).toHaveLength(33);
  expect(document.querySelector(".address-field-status")!.textContent).toBe("33 forslag");
  expect(hint().textContent).toBe("");
});

test("hints at the house number after a street", async () => {
  mount(["search-vesterbrog", "search-vesterbrogade-street", "street-house-numbers"]);
  await enter(input(), "Vesterbrog");
  await expect.poll(() => options().elements()).toHaveLength(33);
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect.element(input()).toHaveValue("Vesterbrogade , 1620 København V");
  await expect.poll(() => hint().textContent).toBe("Skriv husnummeret.");
});

test("hints at the floor and door after a house number", async () => {
  mount([
    "search-vesterbrog",
    "search-vesterbrogade-street",
    "street-house-numbers",
    "search-vesterbrogade-2",
    "search-vesterbrogade-28-units",
  ]);
  await enter(input(), "Vesterbrog");
  await expect.poll(() => options().elements()).toHaveLength(33);
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect.poll(() => (input().element() as HTMLInputElement).selectionStart).toBe(14);
  // KDS finds nothing for a plain 2 here, but the street's house numbers match it by prefix.
  await userEvent.keyboard("2");
  await page
    .getByRole("option", { name: "Vesterbrogade 28, 1620 København V", exact: true })
    .click();
  await expect.element(input()).toHaveValue("Vesterbrogade 28, , 1620 København V");
  await expect.poll(() => hint().textContent).toBe("Skriv etage og dør, eller vælg en.");
});

test("says so when KDS doesn't answer", async () => {
  mount([]);
  await enter(input(), "Vesterbrog");
  await expect
    .poll(() => hint().textContent)
    .toBe("Adressesøgningen svarer ikke lige nu. Du kan stadig skrive adressen selv.");
});

test("the form submits the text and the picked address's id", async () => {
  mount(["search-vesterbrogade-28", "address"]);
  await enter(input(), "Vesterbrogade 28, 1620 København V");
  await expect
    .element(options().nth(1))
    .toHaveTextContent("Vesterbrogade 28, st. 1, 1620 København V");
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  await expect.element(input()).toHaveValue("Vesterbrogade 28, st. 1, 1620 København V");
  await expect
    .poll(() => Object.fromEntries(new FormData(document.querySelector("form")!)))
    .toEqual({ adresse: "Vesterbrogade 28, st. 1, 1620 København V", adresse_id: addressId });
});

test("the clear button empties the field", async () => {
  mount(["search-vesterbrog"]);
  await enter(input(), "Vesterbrog");
  await page.getByRole("button", { name: "Ryd adressen" }).click();
  await expect.element(input()).toHaveValue("");
  await expect.element(input()).toHaveFocus();
});
