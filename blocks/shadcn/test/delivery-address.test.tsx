/**
 * The split-fields example, in real Chrome with the block's stylesheet. Requests are answered
 * from recorded fixtures.
 */
import "../src/styles.css";
import { createClient } from "@dk-address/client";
import { createRef } from "react";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { fixtureFetch } from "@repo/kds-fixtures";
import { DeliveryAddress } from "../src/delivery-address.tsx";

async function renderForm() {
  const form = createRef<HTMLFormElement>();
  const screen = await render(
    <form ref={form} style={{ width: "36rem", padding: "1rem" }}>
      <DeliveryAddress
        client={createClient({ fetch: fixtureFetch("search-vesterbrogade-28-st", "address") })}
        debounceMs={0}
      />
    </form>,
  );
  const posted = () => Object.fromEntries(new FormData(form.current!));
  return { screen, posted };
}

describe("shadcn/ui DeliveryAddress", () => {
  test("a pick fills the fields, and the form posts each one with the address id", async () => {
    const { screen, posted } = await renderForm();
    const street = screen.getByRole("combobox", { name: "Vej og husnummer" });
    await street.click();
    await street.fill("Vesterbrogade 28, st, 1620 København V");
    await screen.getByRole("option", { name: "Vesterbrogade 28, st. 1, 1620 København V" }).click();

    await expect.element(street).toHaveValue("Vesterbrogade 28");
    await expect.element(screen.getByRole("textbox", { name: "Etage" })).toHaveValue("st");
    await expect.element(screen.getByRole("textbox", { name: "By" })).toHaveValue("København V");
    expect(posted()).toEqual({
      street: "Vesterbrogade 28",
      floor: "st",
      door: "1",
      postalCode: "1620",
      city: "København V",
      addressId: "0a3f50a1-919f-32b8-e044-0003ba298018",
    });

    await screen.getByRole("textbox", { name: "Dør" }).fill("2");
    await expect.poll(() => posted().addressId).toBe("");
    expect(posted().door).toBe("2");
  });

  test("the fields can be shown and filled by hand", async () => {
    const { screen, posted } = await renderForm();
    await screen.getByRole("button", { name: /Kan du ikke finde adressen/ }).click();
    await screen.getByRole("textbox", { name: "Postnr." }).fill("8000");
    expect(posted()).toMatchObject({ postalCode: "8000", addressId: "" });
  });
});
