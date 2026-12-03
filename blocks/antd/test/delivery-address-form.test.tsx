/**
 * The split-fields example, in real Chrome inside its Ant Design Form. Requests are answered from
 * recorded fixtures.
 */
import { createClient } from "@dk-address/client";
import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { fixtureFetch } from "@repo/kds-fixtures";
import { DeliveryAddressForm, type DeliveryAddress } from "../src/delivery-address-form.tsx";

/** The options in the open popup. Ant Design renders them without an ARIA role. */
const options = () => [...document.querySelectorAll(".ant-select-item-option")];

async function renderForm() {
  const finished: DeliveryAddress[] = [];
  const screen = await render(
    <div style={{ padding: 16 }}>
      <DeliveryAddressForm
        client={createClient({ fetch: fixtureFetch("search-vesterbrogade-28-st", "address") })}
        debounceMs={0}
        onFinish={(values) => finished.push(values)}
      />
    </div>,
  );
  // Ant Design draws the required mark with CSS, and Chrome counts it in the name: "* By".
  const street = screen.getByRole("combobox", { name: /Vej og husnummer/ });
  const textbox = (name: string) => screen.getByRole("textbox", { name: new RegExp(name) });
  const submit = async () => {
    const before = finished.length;
    await screen.getByRole("button", { name: "Gem" }).click();
    await expect.poll(() => finished.length).toBe(before + 1);
    return finished.at(-1);
  };
  return { screen, street, textbox, submit };
}

describe("Ant Design DeliveryAddressForm", () => {
  test("a pick fills the Form's fields, and editing one drops the address id", async () => {
    const { street, textbox, submit } = await renderForm();
    await street.click();
    await street.fill("Vesterbrogade 28, st, 1620 København V");
    await expect.poll(() => options()).toHaveLength(5);
    const st1 = options().find((option) => option.textContent?.includes("st. 1,"));
    await page.elementLocator(st1!).click();

    await expect.element(street).toHaveValue("Vesterbrogade 28");
    await expect.element(textbox("Etage")).toHaveValue("st");
    await expect.element(textbox("Dør")).toHaveValue("1");
    await expect.element(textbox("Postnr")).toHaveValue("1620");
    await expect.element(textbox("By")).toHaveValue("København V");
    expect(await submit()).toEqual({
      street: "Vesterbrogade 28",
      floor: "st",
      door: "1",
      postalCode: "1620",
      city: "København V",
      addressId: "0a3f50a1-919f-32b8-e044-0003ba298018",
    });

    await textbox("Dør").fill("2");
    expect(await submit()).toMatchObject({ door: "2", addressId: undefined });
  });

  test("clearing the street empties the other fields and the address id", async () => {
    const { street, textbox, submit } = await renderForm();
    await street.click();
    await street.fill("Vesterbrogade 28, st, 1620 København V");
    await expect.poll(() => options()).toHaveLength(5);
    const st1 = options().find((option) => option.textContent?.includes("st. 1,"));
    await page.elementLocator(st1!).click();
    await expect.element(textbox("Dør")).toHaveValue("1");

    // Ant Design's clear icon has no role, and only shows while hovered.
    await street.hover();
    await page.elementLocator(document.querySelector(".ant-select-clear")!).click();
    await expect.element(street).toHaveValue("");
    await expect.element(textbox("Dør")).toHaveValue("");
    await expect.element(textbox("By")).toHaveValue("");
    await textbox("Postnr").fill("8000");
    await textbox("By").fill("Aarhus C");
    await street.fill("Testvej 1");
    expect(await submit()).toMatchObject({ street: "Testvej 1", addressId: undefined });
  });

  test("required fields wait for a submit before they complain", async () => {
    const { screen } = await renderForm();
    await expect.element(screen.getByText("Skriv vej og husnummer")).not.toBeInTheDocument();
    await screen.getByRole("button", { name: "Gem" }).click();
    await expect.element(screen.getByText("Skriv vej og husnummer")).toBeVisible();
    await expect.element(screen.getByText("Skriv postnummeret")).toBeVisible();
  });
});
