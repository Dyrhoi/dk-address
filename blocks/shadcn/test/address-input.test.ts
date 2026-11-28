/** Runs in real Chrome (Bun.WebView) against `browser/scenarios.tsx`, with the block's Tailwind CSS. */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { openScenario, serveTestPage, type TestPage } from "@repo/browser-test";
import page from "./browser/index.html";

const input = "[role=combobox]";
const option = "[role=option]";
const transparent = "rgba(0, 0, 0, 0)";

let server: TestPage;
beforeAll(() => {
  server = serveTestPage(page);
});
afterAll(() => server.stop());

describe("shadcn/ui AddressInput", () => {
  test("renders styled suggestions with an icon per type", async () => {
    await using p = await openScenario(server, "field");
    await p.click(input);
    await p.type("Vesterbrog");
    await p.waitForCount(option, 33);
    expect(await p.text(option)).toBe("Vesterbrogade 1620 København V");
    expect(await p.count(`${option}:first-child svg`)).toBe(1);

    // Tailwind's data-[highlighted]:bg-accent, as the browser paints it.
    const background = `getComputedStyle(document.querySelector("${option}")).backgroundColor`;
    expect(await p.evaluate(background)).toBe(transparent);
    await p.press("ArrowDown");
    await p.waitFor(`${background} !== "${transparent}"`);
  });

  test("picking a street moves the caret into the gap and shows the hint", async () => {
    await using p = await openScenario(server, "field");
    await p.click(input);
    await p.type("Vesterbrog");
    await p.waitForCount(option, 33);
    await p.press("ArrowDown");
    await p.press("Enter");
    await p.waitForValue(input, "Vesterbrogade , 1620 København V");
    await p.waitFor(`document.querySelector("${input}").selectionStart === 14`);
    expect(await p.text("[data-slot=address-input-hint]")).toBe("Type the house number.");
  });

  test("merges your className over the defaults", async () => {
    await using p = await openScenario(server, "field-text-lg");
    const className = (await p.attribute(input, "class")) ?? "";
    expect(className).toContain("text-lg");
    expect(className).not.toContain("text-base");
  });

  test("shows a named clear button once there is text", async () => {
    await using p = await openScenario(server, "field");
    const clear = "button[aria-label=Clear]";
    const visible = `document.querySelector("${clear}")?.checkVisibility() ?? false`;
    expect(await p.evaluate(visible)).toBe(false);
    await p.click(input);
    await p.type("Vesterbrog");
    await p.waitFor(visible);
    await p.click(clear);
    await p.waitForValue(input, "");
  });
});
