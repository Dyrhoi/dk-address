/** Runs in real Chrome (Bun.WebView) against `browser/scenarios.tsx`. */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { openScenario, serveTestPage, type TestPage } from "@repo/browser-test";
import page from "./browser/index.html";

const input = "[role=combobox]";
const option = ".ant-select-item-option";
const fieldValue = `window.__form.getFieldValue("addressId") ?? null`;

let server: TestPage;
beforeAll(() => {
  server = serveTestPage(page);
});
afterAll(() => server.stop());

describe("AddressAutoComplete (Ant Design)", () => {
  test("picking a street keeps the popup open with the caret in the house-number gap", async () => {
    await using p = await openScenario(server, "street");
    await p.click(input);
    await p.type("Vesterbrog");
    await p.waitFor(
      `document.querySelector("${option}")?.textContent.includes("Vesterbrogade 1620 København V")`,
    );

    await p.click(option);
    await p.waitForValue(input, "Vesterbrogade , 1620 København V");
    await p.waitFor(`document.querySelector("${input}").selectionStart === 14`);
    await p.waitFor(
      `document.querySelector("${option}")?.textContent.includes("Vesterbrogade 1A")`,
    );
    expect(await p.evaluate(`document.body.textContent.includes("Type the house number")`)).toBe(
      true,
    );
    expect(await p.evaluate(`document.activeElement === document.querySelector("${input}")`)).toBe(
      true,
    );
  });

  test("a final pick sets the Form.Item value to the address id, and editing clears it", async () => {
    await using p = await openScenario(server, "access-address");
    await p.click(input);
    await p.type("Vesterbrogade 28, 1620 København V");
    await p.waitForCount(option, 1);
    await p.click(option);
    await p.waitFor(`${fieldValue} === "0a3f507b-234e-32b8-e044-0003ba298018"`);

    await p.press("End");
    await p.press("Backspace");
    await p.waitFor(`${fieldValue} === null`);
  });

  test("an id from initialValues prefills the text", async () => {
    await using p = await openScenario(server, "prefilled");
    await p.waitForValue(input, "Vesterbrogade 28, st. 1, 1620 København V");
    expect(await p.evaluate(fieldValue)).toBe("0a3f50a1-919f-32b8-e044-0003ba298018");
  });

  test("resetting the form clears the field", async () => {
    await using p = await openScenario(server, "prefilled");
    await p.waitFor(`document.querySelector("${input}").value !== ""`);
    await p.evaluate(`window.__form.setFieldsValue({ addressId: undefined })`);
    await p.waitForValue(input, "");
  });
});
