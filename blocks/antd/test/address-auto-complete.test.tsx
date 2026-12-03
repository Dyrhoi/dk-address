/**
 * Runs in real Chrome through Vitest browser mode, with the block inside an Ant Design
 * `Form.Item`. Requests are answered from recorded fixtures, so there is no network.
 */
import { createClient } from "@dk-address/client";
import { Form, type FormInstance } from "antd";
import { useEffect } from "react";
import { describe, expect, test } from "vitest";
import { page, userEvent, type Locator } from "vitest/browser";
import { render } from "vitest-browser-react";
// The library's recorded KDS responses, so tests never hit the real API.
import { fixtureFetch, type FixtureName } from "@repo/kds-fixtures";
import {
  AddressAutoComplete,
  type AddressAutoCompleteProps,
} from "../src/address-auto-complete.tsx";

type InFormProps = Omit<AddressAutoCompleteProps, "client"> & {
  fixtures: FixtureName[];
  initialValues?: object;
};

function InForm({
  fixtures,
  initialValues,
  onForm,
  ...props
}: InFormProps & { onForm: (form: FormInstance) => void }) {
  const [form] = Form.useForm();
  useEffect(() => onForm(form), [form, onForm]);
  return (
    <Form form={form} initialValues={initialValues} style={{ maxWidth: 520, padding: 16 }}>
      <Form.Item label="Adresse" name="addressId">
        <AddressAutoComplete
          client={createClient({ fetch: fixtureFetch(...fixtures) })}
          debounceMs={0}
          {...props}
        />
      </Form.Item>
    </Form>
  );
}

/** Renders the block in a form, and reads the form's `addressId` field. */
async function renderInForm(props: InFormProps) {
  let form: FormInstance | undefined;
  const screen = await render(
    <InForm
      {...props}
      onForm={(instance) => {
        form = instance;
      }}
    />,
  );
  return {
    screen,
    // Ant Design adds the label's colon with CSS, so the accessible name is "Adresse :".
    input: screen.getByRole("combobox", { name: /^Adresse\b/ }),
    addressId: (): unknown => form?.getFieldValue("addressId") ?? null,
    form: () => {
      if (!form) throw new Error("The form hasn't rendered yet.");
      return form;
    },
  };
}

/** The options in the open popup. Ant Design renders them without an ARIA role. */
const options = () => [...document.querySelectorAll(".ant-select-item-option")];

async function enter(field: Locator, text: string) {
  await field.click();
  await field.fill(text);
}

const caret = (field: Locator) => (field.element() as HTMLInputElement).selectionStart;

const streetFlow: FixtureName[] = [
  "search-vesterbrog",
  "search-vesterbrogade-street",
  "street-house-numbers",
];

describe("AddressAutoComplete (Ant Design)", () => {
  test("picking a street keeps the popup open with the caret in the house-number gap", async () => {
    const { screen, input } = await renderInForm({ fixtures: streetFlow });
    await enter(input, "Vesterbrog");
    await screen.getByText("Vesterbrogade 1620 København V").click();
    await expect.element(input).toHaveValue("Vesterbrogade , 1620 København V");
    await expect.poll(() => caret(input)).toBe(14);
    await expect.poll(() => options()[0]?.textContent).toContain("Vesterbrogade 1A");
    await expect.element(screen.getByText("Skriv husnummeret")).toBeVisible();
    await expect.element(input).toHaveFocus();
  });

  test("a final pick sets the Form.Item value to the address id, and editing clears it", async () => {
    const { input, addressId } = await renderInForm({
      kind: "accessAddress",
      fixtures: ["search-access-vesterbrogade-28", "access-address"],
    });
    await enter(input, "Vesterbrogade 28, 1620 København V");
    await expect.poll(() => options()).toHaveLength(1);
    await page.elementLocator(options()[0]!).click();
    await expect.poll(addressId).toBe("0a3f507b-234e-32b8-e044-0003ba298018");

    await userEvent.keyboard("{End}{Backspace}");
    await expect.poll(addressId).toBeNull();
  });

  test("an id from initialValues prefills the text, without touching the field", async () => {
    const { input, addressId, form } = await renderInForm({
      fixtures: ["address"],
      initialValues: { addressId: "0a3f50a1-919f-32b8-e044-0003ba298018" },
    });
    await expect.element(input).toHaveValue("Vesterbrogade 28, st. 1, 1620 København V");
    expect(addressId()).toBe("0a3f50a1-919f-32b8-e044-0003ba298018");
    expect(form().isFieldTouched("addressId")).toBe(false);
  });

  test("setting the value to undefined clears the field, and resetFields fills it in again", async () => {
    const { input, form } = await renderInForm({
      fixtures: ["address"],
      initialValues: { addressId: "0a3f50a1-919f-32b8-e044-0003ba298018" },
    });
    await expect.element(input).not.toHaveValue("");
    form().setFieldsValue({ addressId: undefined });
    await expect.element(input).toHaveValue("");
    form().resetFields();
    await expect.element(input).toHaveValue("Vesterbrogade 28, st. 1, 1620 København V");
  });
});
