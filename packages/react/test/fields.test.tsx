/**
 * AddressInput with `fields`, in real Chrome. Requests are answered from recorded fixtures.
 */
import { createRef } from "react";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { createClient } from "@dk-address/client";
import { fixtureFetch, type FixtureName } from "@repo/kds-fixtures";
import {
  AddressInput,
  addressFields,
  addressInputOptions,
  useAddressFields,
  useAddressInput,
} from "../src/index.ts";

const delivery = addressInputOptions({
  fields: addressFields()
    .field("line1", "street houseNumber")
    .field("floor", "floor")
    .field("door", "door")
    .field("postal", "postalCode city"),
  searchField: "line1",
});

const units: FixtureName[] = ["search-vesterbrogade-28-st", "address"];

function DeliveryFields() {
  const { expanded, field, expand } = useAddressFields(delivery);
  if (!expanded) {
    return (
      <button type="button" onClick={expand}>
        Enter it yourself
      </button>
    );
  }
  return (
    <>
      <label>
        Floor <input {...field("floor")} />
      </label>
      <label>
        Door <input {...field("door")} />
      </label>
      <label>
        Postal code and city <input {...field("postal")} />
      </label>
    </>
  );
}

function SelectionReadout() {
  const { state } = useAddressInput();
  return <output data-testid="selection">{state.selection?.details?.id ?? "none"}</output>;
}

function DeliveryForm({
  fixtures,
  formRef,
  idName,
  defaultAddressId,
}: {
  fixtures: FixtureName[];
  formRef?: React.Ref<HTMLFormElement>;
  idName?: string;
  defaultAddressId?: string;
}) {
  return (
    <form ref={formRef}>
      <AddressInput
        client={createClient({ fetch: fixtureFetch(...fixtures) })}
        debounceMs={0}
        {...delivery}
        idName={idName}
        defaultAddressId={defaultAddressId}
      >
        <AddressInput.Label>Street and number</AddressInput.Label>
        <AddressInput.Control>
          <AddressInput.Input style={{ width: "20rem" }} />
        </AddressInput.Control>
        <AddressInput.Popup>
          <AddressInput.List />
        </AddressInput.Popup>
        <DeliveryFields />
        <SelectionReadout />
      </AddressInput>
    </form>
  );
}

describe("AddressInput with fields", () => {
  test("a pick splits the address into the fields, and a form posts each one", async () => {
    const formRef = createRef<HTMLFormElement>();
    const screen = await render(<DeliveryForm fixtures={units} formRef={formRef} />);
    const input = screen.getByRole("combobox", { name: "Street and number" });
    await expect.element(screen.getByRole("textbox", { name: "Floor" })).not.toBeInTheDocument();

    await input.click();
    await input.fill("Vesterbrogade 28, st, 1620 København V");
    await screen.getByRole("option", { name: "Vesterbrogade 28, st. 1, 1620 København V" }).click();

    await expect.element(input).toHaveValue("Vesterbrogade 28");
    await expect.element(screen.getByRole("textbox", { name: "Floor" })).toHaveValue("st");
    await expect.element(screen.getByRole("textbox", { name: "Door" })).toHaveValue("1");
    const postal = screen.getByRole("textbox", { name: "Postal code and city" });
    await expect.element(postal).toHaveValue("1620 København V");
    await expect
      .element(screen.getByTestId("selection"))
      .toHaveTextContent("0a3f50a1-919f-32b8-e044-0003ba298018");

    expect(Object.fromEntries(new FormData(formRef.current!))).toEqual({
      line1: "Vesterbrogade 28",
      floor: "st",
      door: "1",
      postal: "1620 København V",
    });
  });

  test("editing a field clears the picked address", async () => {
    const screen = await render(<DeliveryForm fixtures={units} />);
    const input = screen.getByRole("combobox", { name: "Street and number" });
    await input.click();
    await input.fill("Vesterbrogade 28, st, 1620 København V");
    await screen.getByRole("option", { name: "Vesterbrogade 28, st. 1, 1620 København V" }).click();
    await expect.element(screen.getByTestId("selection")).not.toHaveTextContent("none");

    const door = screen.getByRole("textbox", { name: "Door" });
    await door.fill("2");
    await expect.element(door).toHaveValue("2");
    await expect.element(screen.getByTestId("selection")).toHaveTextContent("none");
  });

  test("defaultAddressId fills the fields, and idName submits the id until a field is edited", async () => {
    const formRef = createRef<HTMLFormElement>();
    const screen = await render(
      <DeliveryForm
        fixtures={["address"]}
        formRef={formRef}
        idName="addressId"
        defaultAddressId="0a3f50a1-919f-32b8-e044-0003ba298018"
      />,
    );
    const door = screen.getByRole("textbox", { name: "Door" });
    await expect.element(door).toHaveValue("1");
    expect(new FormData(formRef.current!).get("addressId")).toBe(
      "0a3f50a1-919f-32b8-e044-0003ba298018",
    );

    await door.fill("2");
    await expect.poll(() => new FormData(formRef.current!).get("addressId")).toBe("");
  });

  test("when search fails, the fields show with what was typed", async () => {
    const screen = await render(<DeliveryForm fixtures={["error-token"]} />);
    const input = screen.getByRole("combobox", { name: "Street and number" });
    await input.click();
    await input.fill("Vesterbrog");
    await expect.element(screen.getByRole("textbox", { name: "Floor" })).toBeVisible();
    await expect.element(input).toHaveValue("Vesterbrog");
  });

  test("the fields can be shown and filled by hand", async () => {
    const formRef = createRef<HTMLFormElement>();
    const screen = await render(<DeliveryForm fixtures={[]} formRef={formRef} />);
    await screen.getByRole("button", { name: "Enter it yourself" }).click();
    await screen.getByRole("textbox", { name: "Postal code and city" }).fill("8000 Aarhus C");
    expect(new FormData(formRef.current!).get("postal")).toBe("8000 Aarhus C");
    expect(new FormData(formRef.current!).get("line1")).toBe("");
  });
});
