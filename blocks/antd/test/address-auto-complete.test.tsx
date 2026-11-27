import { afterEach, describe, expect, test } from "bun:test";
import { createClient } from "@repo/adressevaelger/client";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Form, type FormInstance } from "antd";
import { createRef } from "react";
// The library's recorded KDS responses, so tests never hit the real API.
import { fixtureFetch } from "../../../packages/adressevaelger/test/helpers.ts";
import {
  AddressAutoComplete,
  type AddressAutoCompleteProps,
} from "../src/address-auto-complete.tsx";

afterEach(cleanup);

const streetFlow = ["search-vesterbrog", "search-vesterbrogade-street", "street-house-numbers"];

function renderInForm({
  fixtures,
  initialValues,
  ...props
}: Omit<AddressAutoCompleteProps, "client"> & { fixtures: string[]; initialValues?: object }) {
  const form = createRef<FormInstance>();
  render(
    <Form ref={form} initialValues={initialValues}>
      <Form.Item label="Address" name="addressId">
        <AddressAutoComplete
          client={createClient({ fetch: fixtureFetch(...fixtures) })}
          debounceMs={0}
          {...props}
        />
      </Form.Item>
    </Form>,
  );
  const input = screen.getByRole("combobox", { name: "Address" }) as HTMLInputElement;
  return { input, form };
}

function options(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(".ant-select-item-option")];
}

describe("AddressAutoComplete (antd)", () => {
  test("picking a street keeps the popup open with the caret in the house-number gap", async () => {
    const { input } = renderInForm({ fixtures: streetFlow });
    input.focus();
    fireEvent.change(input, { target: { value: "Vesterbrog" } });
    await waitFor(() =>
      expect(options()[0]?.textContent).toContain("Vesterbrogade 1620 København V"),
    );

    fireEvent.click(options()[0]!);
    await waitFor(() => expect(input.value).toBe("Vesterbrogade , 1620 København V"));
    await waitFor(() => expect(input.selectionStart).toBe(14));
    await waitFor(() => expect(options()[0]?.textContent).toContain("Vesterbrogade 1A"));
    expect(document.body.textContent).toContain("Type the house number");
  });

  test("a final pick sets the Form.Item value to the address id, and editing clears it", async () => {
    const { input, form } = renderInForm({
      kind: "accessAddress",
      fixtures: ["search-access-vesterbrogade-28", "access-address"],
    });
    input.focus();
    fireEvent.change(input, { target: { value: "Vesterbrogade 28, 1620 København V" } });
    await waitFor(() => expect(options()).toHaveLength(1));
    fireEvent.click(options()[0]!);
    await waitFor(() =>
      expect(form.current?.getFieldValue("addressId")).toBe("0a3f507b-234e-32b8-e044-0003ba298018"),
    );

    fireEvent.change(input, { target: { value: "Vesterbrogade 28, 1620 København" } });
    await waitFor(() => expect(form.current?.getFieldValue("addressId")).toBeUndefined());
  });

  test("an id from initialValues prefills the text", async () => {
    const { input, form } = renderInForm({
      fixtures: ["address"],
      initialValues: { addressId: "0a3f50a1-919f-32b8-e044-0003ba298018" },
    });
    await waitFor(() => expect(input.value).toBe("Vesterbrogade 28, st. 1, 1620 København V"));
    expect(form.current?.getFieldValue("addressId")).toBe("0a3f50a1-919f-32b8-e044-0003ba298018");
  });

  test("resetting the form clears the field", async () => {
    const { input, form } = renderInForm({
      fixtures: ["address"],
      initialValues: { addressId: "0a3f50a1-919f-32b8-e044-0003ba298018" },
    });
    await waitFor(() => expect(input.value).not.toBe(""));
    form.current?.setFieldsValue({ addressId: undefined });
    await waitFor(() => expect(input.value).toBe(""));
  });
});
