/**
 * `<dk-address>` in real Chrome, through Vitest browser mode and Playwright. Clicks and key presses
 * are trusted input events. Requests are answered from recorded fixtures, so there is no network.
 */
import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent, type Locator } from "vitest/browser";
import { createClient } from "@dk-address/client";
import { fixtureFetch, sleep, type FakeFetch, type FixtureName } from "@repo/kds-fixtures";
import type { DkAddressElement, LoadedSelection } from "../src/index.ts";
import "../src/index.ts";

const streetFlow: FixtureName[] = [
  "search-vesterbrog",
  "search-vesterbrogade-street",
  "street-house-numbers",
];

const addressId = "0a3f50a1-919f-32b8-e044-0003ba298018";
const addressLabel = "Vesterbrogade 28, st. 1, 1620 København V";

const fieldMarkup = (attributes = "") => `
  <dk-address debounce-ms="0" ${attributes}>
    <dk-address-label>Adresse</dk-address-label>
    <dk-address-control data-testid="control">
      <dk-address-input><input style="width: 20rem" /></dk-address-input>
      <dk-address-clear><button type="button">Ryd</button></dk-address-clear>
    </dk-address-control>
    <dk-address-popup hidden>
      <dk-address-empty>Ingen adresser fundet.</dk-address-empty>
      <dk-address-list></dk-address-list>
    </dk-address-popup>
  </dk-address>`;

/** Put `markup` in the page with the field's client answering from `fixtures`, set before it connects. */
function mount(
  markup: string,
  fixtures: FixtureName[],
): { field: DkAddressElement; fetch: FakeFetch } {
  const template = document.createElement("template");
  template.innerHTML = markup;
  const fetch = fixtureFetch(...fixtures);
  const field = template.content.querySelector("dk-address")!;
  field.client = createClient({ fetch });
  document.body.replaceChildren(template.content);
  return { field: document.querySelector("dk-address")!, fetch };
}

const input = () => page.getByRole("combobox", { name: "Adresse" });
const options = () => page.getByRole("option");
const caret = (field: Locator) => (field.element() as HTMLInputElement).selectionStart;

/** Focus `field`, then enter `text` as one `input` event (like a paste), without key events. */
async function enter(field: Locator, text: string) {
  await field.click();
  await field.fill(text);
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("<dk-address>", () => {
  test("shows suggestions as options with their type", async () => {
    mount(fieldMarkup(), streetFlow);
    await enter(input(), "Vesterbrog");
    await expect.poll(() => options().elements()).toHaveLength(33);
    await expect.element(options().first()).toHaveTextContent("Vesterbrogade 1620 København V");
    await expect.element(options().first()).toHaveAttribute("data-type", "street");
    await expect.element(input()).toHaveAttribute("aria-expanded", "true");
    await expect.element(page.getByTestId("control")).toHaveAttribute("data-open");
  });

  test("picking a street keeps the list open with the caret in the house-number gap", async () => {
    mount(fieldMarkup(), streetFlow);
    await enter(input(), "Vesterbrog");
    await expect.poll(() => options().elements()).toHaveLength(33);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.element(input()).toHaveValue("Vesterbrogade , 1620 København V");
    await expect.poll(() => caret(input())).toBe(14);
    await expect.poll(() => options().elements()).toHaveLength(100);
    await expect.element(input()).toHaveAttribute("aria-expanded", "true");
  });

  test("clicking a suggestion picks it and keeps focus in the input", async () => {
    mount(fieldMarkup(), streetFlow);
    await enter(input(), "Vesterbrog");
    await expect.poll(() => options().elements()).toHaveLength(33);
    await options().first().click();
    await expect.element(input()).toHaveValue("Vesterbrogade , 1620 København V");
    await expect.element(input()).toHaveFocus();
  });

  // ui-sdk reports no text change for a suggestion whose label is already the text. A tap, unlike
  // a mouse, doesn't hover the suggestion first, so nothing is highlighted when it lands.
  test("tapping a suggestion whose label is already the text picks it", async () => {
    const { field } = mount(fieldMarkup(), ["search-vesterbrogade-28", "address-vesterbrogade-28"]);
    await enter(input(), "Vesterbrogade 28, 1620 København V");
    await expect.element(options().first()).toHaveTextContent("Vesterbrogade 28, 1620 København V");
    (options().first().element() as HTMLElement).click();
    await expect
      .poll(() => field.selection?.suggestion.label)
      .toBe("Vesterbrogade 28, 1620 København V");
    await expect.element(input()).toHaveAttribute("aria-expanded", "false");
  });

  test("fires addressselect with the details once a whole address is picked", async () => {
    const { field } = mount(fieldMarkup('kind="accessAddress"'), [
      "search-access-vesterbrogade-28",
      "access-address",
    ]);
    const selections: LoadedSelection[] = [];
    field.addEventListener("addressselect", (event) => selections.push(event.detail));
    await enter(input(), "Vesterbrogade 28, 1620 København V");
    await expect.poll(() => options().elements()).toHaveLength(1);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.poll(() => selections).toHaveLength(1);
    expect(selections[0]?.status).toBe("success");
    expect(selections[0]?.details.label).toBe("Vesterbrogade 28, 1620 København V");
    expect(field.selection).toBe(selections[0]);
    await expect.element(input()).toHaveAttribute("aria-expanded", "false");
  });

  // ui-sdk would put back the text typed before the pick, "Vesterbrogade 28, 1620 København V".
  test("Escape after reopening the list keeps the picked address", async () => {
    const errors: string[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.message);
    window.addEventListener("error", onError);
    try {
      const { field } = mount(fieldMarkup(), ["search-vesterbrogade-28", "address"]);
      await enter(input(), "Vesterbrogade 28, 1620 København V");
      await expect.element(options().nth(1)).toHaveTextContent(addressLabel);
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      await expect.element(input()).toHaveValue(addressLabel);
      await expect.element(input()).toHaveAttribute("aria-expanded", "false");

      await userEvent.keyboard("{ArrowDown}");
      await expect.element(input()).toHaveAttribute("aria-expanded", "true");
      await userEvent.keyboard("{Escape}");
      await expect.element(input()).toHaveAttribute("aria-expanded", "false");
      await expect.element(input()).toHaveValue(addressLabel);
      expect(field.selection?.suggestion.label).toBe(addressLabel);
      // ui-sdk checks a cancelled change shortly after the key press.
      await sleep(1000);
      expect(errors).toEqual([]);
    } finally {
      window.removeEventListener("error", onError);
    }
  });

  test("statechange reports each change, and state holds the latest", async () => {
    const { field } = mount(fieldMarkup(), ["search-vesterbrog"]);
    const statuses: string[] = [];
    field.addEventListener("statechange", (event) => statuses.push(event.detail.status));
    await enter(input(), "Vesterbrog");
    await expect.poll(() => field.state?.suggestions.length).toBe(33);
    expect(statuses).toContain("loading");
    expect(statuses.at(-1)).toBe("success");
    expect(field.state?.value).toBe("Vesterbrog");
  });

  test("dk-address-empty holds its text only once a search has found nothing", async () => {
    mount(fieldMarkup(), ["search-vesterbrog", "search-vesterbrogade-2"]);
    const empty = () => document.querySelector("dk-address-empty")!;
    expect(empty().textContent).toBe("");
    await enter(input(), "Vesterbrog");
    await expect.poll(() => options().elements()).toHaveLength(33);
    expect(empty().textContent).toBe("");
    // KDS matches house numbers exactly, and Vesterbrogade 1620 has no plain 2.
    await input().fill("Vesterbrogade 2, 1620 København V");
    await expect.poll(() => empty().textContent).toBe("Ingen adresser fundet.");
    await expect.poll(() => options().elements()).toHaveLength(0);
  });

  test("Clear empties the field", async () => {
    mount(fieldMarkup(), streetFlow);
    await enter(input(), "Vesterbrog");
    await expect.poll(() => options().elements()).toHaveLength(33);
    await page.getByRole("button", { name: "Ryd" }).click();
    await expect.element(input()).toHaveValue("");
  });

  test("the popup lines up with dk-address-control, not the input inside it", async () => {
    mount(
      `<dk-address debounce-ms="0">
        <dk-address-label>Adresse</dk-address-label>
        <dk-address-control data-testid="control" style="display: flex; width: 30rem; padding-left: 3rem; margin-left: 40px">
          <dk-address-input><input style="flex: 1" /></dk-address-input>
        </dk-address-control>
        <dk-address-popup hidden data-testid="popup" style="width: var(--anchor-width); padding: 0; border: 0; margin: 0">
          <dk-address-list></dk-address-list>
        </dk-address-popup>
      </dk-address>`,
      ["search-vesterbrog"],
    );
    await enter(input(), "Vesterbrog");
    await expect.poll(() => options().elements()).toHaveLength(33);
    const edges = (locator: Locator) => {
      const rect = locator.element().getBoundingClientRect();
      return { left: Math.round(rect.left), width: Math.round(rect.width) };
    };
    await expect
      .poll(() => edges(page.getByTestId("popup")))
      .toEqual(edges(page.getByTestId("control")));
  });

  test("searches only the municipalities in municipality-codes", async () => {
    const { fetch } = mount(fieldMarkup('municipality-codes="0101"'), [
      "search-vesterbrog-kommune-0101",
    ]);
    await enter(input(), "Vesterbrog");
    await expect.poll(() => options().elements().length).toBeGreaterThan(0);
    expect(fetch.calls[0]).toContain("kommunekode=0101");
  });

  test("default-address-id fills the field without opening the list or taking focus", async () => {
    const { field } = mount(fieldMarkup(`default-address-id="${addressId}"`), ["address"]);
    await expect.element(input()).toHaveValue(addressLabel);
    await expect.element(input()).toHaveAttribute("aria-expanded", "false");
    await expect.element(input()).not.toHaveFocus();
    expect(field.selection?.details?.id).toBe(addressId);
  });

  test("the form submits the text under name and the picked id under id-name", async () => {
    mount(
      `<form>${fieldMarkup(`name="adresse" id-name="adresse_id" default-address-id="${addressId}"`)}</form>`,
      ["address"],
    );
    const form = document.querySelector("form")!;
    await expect.element(input()).toHaveValue(addressLabel);
    expect(Object.fromEntries(new FormData(form))).toEqual({
      adresse: addressLabel,
      adresse_id: addressId,
    });

    await enter(input(), "Vesterbrogade 28");
    expect(Object.fromEntries(new FormData(form))).toEqual({
      adresse: "Vesterbrogade 28",
      adresse_id: "",
    });
  });

  test("a form reset fills in default-address-id again", async () => {
    mount(
      `<form>${fieldMarkup(`default-address-id="${addressId}"`)}<button type="reset">Nulstil</button></form>`,
      ["address"],
    );
    await expect.element(input()).toHaveValue(addressLabel);
    await input().fill("Noget andet");
    await expect.element(input()).toHaveValue("Noget andet");
    await userEvent.keyboard("{Escape}");
    await page.getByRole("button", { name: "Nulstil" }).click();
    await expect.element(input()).toHaveValue(addressLabel);
  });

  test("address-id fills the field, addressId reads the picked id, and an empty one empties it", async () => {
    const { field } = mount(fieldMarkup(`address-id="${addressId}"`), ["address"]);
    await expect.element(input()).toHaveValue(addressLabel);
    expect(field.addressId).toBe(addressId);
    field.setAttribute("address-id", "");
    await expect.element(input()).toHaveValue("");
    expect(field.addressId).toBe("");
  });

  test("setting addressId fills the field, and an empty id empties it", async () => {
    const { field } = mount(fieldMarkup(), ["address"]);
    field.addressId = addressId;
    await expect.element(input()).toHaveValue(addressLabel);
    expect(field.addressId).toBe(addressId);
    field.addressId = "";
    await expect.element(input()).toHaveValue("");
    expect(field.addressId).toBe("");
  });

  test("an addressId set before the element is defined fills it once it connects", async () => {
    const template = document.createElement("template");
    template.innerHTML = fieldMarkup();
    // Elements in a template aren't upgraded, so this sets a plain property, as a framework might.
    const pending = template.content.querySelector("dk-address")!;
    pending.client = createClient({ fetch: fixtureFetch("address") });
    pending.addressId = addressId;
    document.body.replaceChildren(template.content);
    await expect.element(input()).toHaveValue(addressLabel);
    expect(document.querySelector("dk-address")!.addressId).toBe(addressId);
  });

  test("addressidchange reports a pick, and an empty id once the text is edited", async () => {
    const { field } = mount(fieldMarkup(), ["search-vesterbrogade-28", "address"]);
    const ids: string[] = [];
    field.addEventListener("addressidchange", (event) => ids.push(event.detail.value));
    await enter(input(), "Vesterbrogade 28, 1620 København V");
    await expect.element(options().nth(1)).toHaveTextContent(addressLabel);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await expect.poll(() => ids).toEqual([addressId]);
    await userEvent.keyboard("{Backspace}");
    await expect.poll(() => ids).toEqual([addressId, ""]);
    expect(field.addressId).toBe("");
  });

  // Like Vue's `:address-id` with `@addressidchange`: the id comes back a tick after it's reported.
  test("writing addressidchange back into addressId keeps the text being edited", async () => {
    const { field } = mount(fieldMarkup(), ["search-vesterbrogade-28", "address"]);
    field.addEventListener("addressidchange", (event) => {
      const { value } = event.detail;
      setTimeout(() => (field.addressId = value));
    });
    await enter(input(), "Vesterbrogade 28, 1620 København V");
    await expect.element(options().nth(1)).toHaveTextContent(addressLabel);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await expect.poll(() => field.addressId).toBe(addressId);
    await userEvent.keyboard("{Backspace}");
    await expect.poll(() => field.addressId).toBe("");
    await sleep(50);
    await expect.element(input()).toHaveValue(addressLabel.slice(0, -1));
  });

  test("selectById() and clear() drive the field from outside", async () => {
    const { field } = mount(fieldMarkup(), ["address"]);
    const result = await field.selectById(addressId);
    expect(result.status === "success" && result.selection.details.id).toBe(addressId);
    await expect.element(input()).toHaveValue(addressLabel);
    field.clear();
    await expect.element(input()).toHaveValue("");
    expect(field.selection).toBeNull();
  });

  test("defines only dk-address elements", () => {
    expect(customElements.get("ui-autocomplete")).toBeUndefined();
    expect(customElements.get("ui-autocomplete-input")).toBeUndefined();
    for (const tag of [
      "dk-address",
      "dk-address-label",
      "dk-address-control",
      "dk-address-input",
      "dk-address-clear",
      "dk-address-popup",
      "dk-address-status",
      "dk-address-empty",
      "dk-address-list",
      "dk-address-item",
    ]) {
      expect(customElements.get(tag), tag).toBeDefined();
    }
  });

  test("the open list's accessibility tree", async () => {
    mount(fieldMarkup('kind="accessAddress"'), ["search-access-vesterbrogade-28"]);
    await enter(input(), "Vesterbrogade 28, 1620 København V");
    await expect.element(page.getByRole("listbox")).toMatchAriaInlineSnapshot(`
      - listbox "Adresse":
        - option "Vesterbrogade 28, 1620 København V"
    `);
  });
});
