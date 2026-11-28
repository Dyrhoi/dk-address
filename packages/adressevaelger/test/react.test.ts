/**
 * React tests run in real Chrome (Bun.WebView), against the scenarios in `browser/scenarios.tsx`.
 * Clicks and key presses are trusted input events, so this is the same code path a user hits.
 */
import { describe, expect, test } from "bun:test";
import { testPage } from "@repo/browser-test";
import page from "./browser/index.html";

const input = "[role=combobox]";
const option = "[role=option]";

const scenarios = testPage(page);

describe("AddressInput", () => {
  test("shows suggestions as options with their type", async () => {
    await using p = await scenarios.open("field");
    await p.click(input);
    await p.type("Vesterbrog");
    await p.waitForCount(option, 33);
    expect(await p.text(option)).toBe("Vesterbrogade 1620 København V");
    expect(await p.attribute(option, "data-type")).toBe("street");
    expect(await p.attribute(input, "aria-expanded")).toBe("true");
    expect(await p.attribute("[data-testid=control]", "data-open")).not.toBeNull();
    expect(await p.evaluate(`document.querySelector("${input}").labels[0]?.textContent`)).toBe(
      "Address",
    );
  });

  test("picking a street keeps the list open with the caret in the house-number gap", async () => {
    await using p = await scenarios.open("field");
    await p.click(input);
    await p.type("Vesterbrog");
    await p.waitForCount(option, 33);
    await p.press("ArrowDown");
    await p.press("Enter");
    await p.waitForValue(input, "Vesterbrogade , 1620 København V");
    await p.waitFor(`document.querySelector("${input}").selectionStart === 14`);
    await p.waitForCount(option, 100);
  });

  test("clicking a suggestion picks it and keeps focus in the input", async () => {
    await using p = await scenarios.open("field");
    await p.click(input);
    await p.type("Vesterbrog");
    await p.waitForCount(option, 33);
    await p.click(option);
    await p.waitForValue(input, "Vesterbrogade , 1620 København V");
    expect(await p.evaluate(`document.activeElement === document.querySelector("${input}")`)).toBe(
      true,
    );
  });

  test("passes className and style through, with className as a function of state", async () => {
    await using p = await scenarios.open("field");
    expect(await p.evaluate(`document.querySelector("${input}").style.width`)).toBe("20rem");
    await p.click(input);
    await p.type("Vesterbrog");
    await p.waitForCount(option, 33);
    await p.press("ArrowDown");
    await p.waitFor(`document.querySelector("${option}").className === "item is-highlighted"`);
    expect(await p.evaluate(`document.querySelectorAll("${option}")[1].className`)).toBe("item");
  });

  test("renders one Item per suggestion when List has no children", async () => {
    await using p = await scenarios.open("default-list");
    await p.click(input);
    await p.type("Vesterbrog");
    await p.waitForCount(option, 33);
    expect(await p.text(option)).toBe("Vesterbrogade 1620 København V");
  });

  test("finishes on a house number when searching access addresses", async () => {
    await using p = await scenarios.open("field-access-address");
    await p.click(input);
    await p.type("Vesterbrogade 28, 1620 København V");
    await p.waitForCount(option, 1);
    await p.press("ArrowDown");
    await p.press("Enter");
    await p.waitFor(
      `document.querySelector("[data-testid=selection]").textContent === "Vesterbrogade 28, 1620 København V"`,
    );
    expect(await p.attribute(input, "aria-expanded")).toBe("false");
  });

  test("Clear empties the field", async () => {
    await using p = await scenarios.open("field");
    await p.click(input);
    await p.type("Vesterbrog");
    await p.waitForCount(option, 33);
    await p.click("[data-testid=clear]");
    await p.waitForValue(input, "");
  });

  test("parts outside AddressInput explain what is wrong", async () => {
    await using p = await scenarios.open("part-outside-root");
    expect(await p.text("[data-scenario-error]")).toBe(
      "<AddressInput.Input> must be inside <AddressInput>",
    );
  });
});

describe("useAddressAutosuggest", () => {
  test("drives any input and moves its caret after a pick", async () => {
    await using p = await scenarios.open("custom-ui");
    const textbox = "input[aria-label=Address]";
    await p.click(textbox);
    await p.type("Vesterbrog");
    await p.waitFor(
      `document.querySelector("button")?.textContent === "Vesterbrogade 1620 København V"`,
    );
    await p.click("button");
    await p.waitForValue(textbox, "Vesterbrogade , 1620 København V");
    await p.waitFor(`document.querySelector("${textbox}").selectionStart === 14`);
    expect(
      await p.evaluate(`document.activeElement === document.querySelector("${textbox}")`),
    ).toBe(true);
  });
});
