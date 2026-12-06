/**
 * React tests in real Chrome, through Vitest browser mode and Playwright. Clicks and key presses
 * are trusted input events, so this is the same code path a user hits. Requests are answered
 * from recorded fixtures, so there is no network.
 */
import { Component, createRef, StrictMode, useState, type ReactNode } from "react";
import { describe, expect, test } from "vitest";
import { type Locator, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { createClient } from "@dk-address/client";
import { fixtureFetch, sleep, type FixtureName } from "@repo/kds-fixtures";
import {
  AddressInput,
  addressFields,
  addressInputOptions,
  suggestionKey,
  useAddressAutosuggest,
  useAddressFields,
  useAddressInput,
  type AddressInputProps,
  type Selection,
} from "../src/index.ts";

const streetFlow: FixtureName[] = [
  "search-vesterbrog",
  "search-vesterbrogade-street",
  "street-house-numbers",
];

function SelectionReadout() {
  const { state } = useAddressInput();
  return (
    <>
      <output data-testid="selection">{state.selection?.details?.label ?? "none"}</output>
      <output data-testid="selection-label">{state.selection?.suggestion.label ?? "none"}</output>
    </>
  );
}

type FieldProps = AddressInputProps & { fixtures: FixtureName[] };

function Field({ fixtures, ...props }: FieldProps) {
  return (
    <AddressInput
      debounceMs={0}
      {...props}
      client={createClient({ fetch: fixtureFetch(...fixtures) })}
    >
      <AddressInput.Label>Address</AddressInput.Label>
      <AddressInput.Control data-testid="control">
        <AddressInput.Input style={{ width: "20rem" }} />
        <AddressInput.Clear>Clear</AddressInput.Clear>
      </AddressInput.Control>
      <AddressInput.Popup>
        <AddressInput.Empty>No addresses found.</AddressInput.Empty>
        <AddressInput.List>
          {(suggestion) => (
            <AddressInput.Item
              suggestion={suggestion}
              className={(state) => (state.highlighted ? "item is-highlighted" : "item")}
            />
          )}
        </AddressInput.List>
      </AddressInput.Popup>
      <SelectionReadout />
    </AddressInput>
  );
}

function CustomUi() {
  const { state, store, inputRef } = useAddressAutosuggest({
    client: createClient({ fetch: fixtureFetch(...streetFlow) }),
    debounceMs: 0,
  });
  return (
    <div>
      <input
        aria-label="Address"
        ref={inputRef}
        value={state.value}
        onChange={(event) => store.setInput(event.target.value)}
      />
      {state.suggestions.map((suggestion) => (
        <button
          key={suggestionKey(suggestion)}
          type="button"
          // Keep focus in the input, so the caret can move into the gap after the pick.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => void store.select(suggestion)}
        >
          {suggestion.label}
        </button>
      ))}
    </div>
  );
}

/** Shows a render error as text, so a test can assert on the message. */
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override render() {
    return this.state.error ? (
      <pre role="alert">{this.state.error.message}</pre>
    ) : (
      this.props.children
    );
  }
}

/** Focus `field`, then enter `text` as one `input` event (like a paste), without key events. */
async function enter(field: Locator, text: string) {
  await field.click();
  await field.fill(text);
}

/** Sized by the anchor alone: no padding, border or margin from the popover UA styles. */
const popupStyle = { width: "var(--anchor-width)", padding: 0, border: 0, margin: 0 };

/** Left edge and width in whole pixels, so a failure shows both boxes. */
const edges = (rect: DOMRect) => ({ left: Math.round(rect.left), width: Math.round(rect.width) });

const caret = (field: Locator) => (field.element() as HTMLInputElement).selectionStart;

describe("AddressInput", () => {
  test("shows suggestions as options with their type", async () => {
    const screen = await render(<Field fixtures={streetFlow} />);
    // Finding it by name also checks that the label is wired to the input.
    const input = screen.getByRole("combobox", { name: "Address" });
    const options = screen.getByRole("option");
    await enter(input, "Vesterbrog");
    await expect.poll(() => options.elements()).toHaveLength(33);
    await expect.element(options.first()).toHaveTextContent("Vesterbrogade 1620 København V");
    await expect.element(options.first()).toHaveAttribute("data-type", "street");
    await expect.element(input).toHaveAttribute("aria-expanded", "true");
    await expect.element(screen.getByTestId("control")).toHaveAttribute("data-open");
  });

  test("picking a street keeps the list open with the caret in the house-number gap", async () => {
    const screen = await render(<Field fixtures={streetFlow} />);
    const input = screen.getByRole("combobox", { name: "Address" });
    const options = screen.getByRole("option");
    await enter(input, "Vesterbrog");
    await expect.poll(() => options.elements()).toHaveLength(33);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.element(input).toHaveValue("Vesterbrogade , 1620 København V");
    await expect.poll(() => caret(input)).toBe(14);
    await expect.poll(() => options.elements()).toHaveLength(100);
  });

  test("clicking a suggestion picks it and keeps focus in the input", async () => {
    const screen = await render(<Field fixtures={streetFlow} />);
    const input = screen.getByRole("combobox", { name: "Address" });
    const options = screen.getByRole("option");
    await enter(input, "Vesterbrog");
    await expect.poll(() => options.elements()).toHaveLength(33);
    await options.first().click();
    await expect.element(input).toHaveValue("Vesterbrogade , 1620 København V");
    await expect.element(input).toHaveFocus();
  });

  // ui-sdk reports no text change for a suggestion whose label is already the text. A tap, unlike
  // a mouse, doesn't hover the suggestion first, so nothing is highlighted when it lands.
  test("tapping a suggestion whose label is already the text picks it", async () => {
    const screen = await render(
      <Field fixtures={["search-vesterbrogade-28", "address-vesterbrogade-28"]} />,
    );
    const input = screen.getByRole("combobox", { name: "Address" });
    const options = screen.getByRole("option");
    await enter(input, "Vesterbrogade 28, 1620 København V");
    await expect.element(options.first()).toHaveTextContent("Vesterbrogade 28, 1620 København V");
    (options.first().element() as HTMLElement).click();
    await expect
      .element(screen.getByTestId("selection-label"))
      .toHaveTextContent("Vesterbrogade 28, 1620 København V");
    await expect.element(input).toHaveAttribute("aria-expanded", "false");
  });

  test("passes className and style through, with className as a function of state", async () => {
    const screen = await render(<Field fixtures={streetFlow} />);
    const input = screen.getByRole("combobox", { name: "Address" });
    const options = screen.getByRole("option");
    expect((input.element() as HTMLElement).style.width).toBe("20rem");
    await enter(input, "Vesterbrog");
    await expect.poll(() => options.elements()).toHaveLength(33);
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(options.first()).toHaveClass("item is-highlighted", { exact: true });
    await expect.element(options.nth(1)).toHaveClass("item", { exact: true });
  });

  test("renders one Item per suggestion when List has no children", async () => {
    const screen = await render(
      <AddressInput
        client={createClient({ fetch: fixtureFetch("search-vesterbrog") })}
        debounceMs={0}
      >
        <AddressInput.Label>Address</AddressInput.Label>
        <AddressInput.Input />
        <AddressInput.Popup>
          <AddressInput.List />
        </AddressInput.Popup>
      </AddressInput>,
    );
    const options = screen.getByRole("option");
    await enter(screen.getByRole("combobox", { name: "Address" }), "Vesterbrog");
    await expect.poll(() => options.elements()).toHaveLength(33);
    await expect.element(options.first()).toHaveTextContent("Vesterbrogade 1620 København V");
  });

  test("finishes on a house number when searching access addresses", async () => {
    const screen = await render(
      <Field
        kind="accessAddress"
        fixtures={["search-access-vesterbrogade-28", "access-address"]}
      />,
    );
    const input = screen.getByRole("combobox", { name: "Address" });
    await enter(input, "Vesterbrogade 28, 1620 København V");
    await expect.poll(() => screen.getByRole("option").elements()).toHaveLength(1);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect
      .element(screen.getByTestId("selection"))
      .toHaveTextContent("Vesterbrogade 28, 1620 København V");
    await expect.element(input).toHaveAttribute("aria-expanded", "false");
  });

  // ui-sdk would put back the text typed before the pick, "Vesterbrogade 28, 1620 København V".
  test("Escape after reopening the list keeps the picked address", async () => {
    const errors: string[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.message);
    window.addEventListener("error", onError);
    try {
      const screen = await render(<Field fixtures={["search-vesterbrogade-28", "address"]} />);
      const input = screen.getByRole("combobox", { name: "Address" });
      const options = screen.getByRole("option");
      const picked = "Vesterbrogade 28, st. 1, 1620 København V";
      await enter(input, "Vesterbrogade 28, 1620 København V");
      await expect.element(options.nth(1)).toHaveTextContent(picked);
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      await expect.element(input).toHaveValue(picked);
      await expect.element(input).toHaveAttribute("aria-expanded", "false");

      await userEvent.keyboard("{ArrowDown}");
      await expect.element(input).toHaveAttribute("aria-expanded", "true");
      await userEvent.keyboard("{Escape}");
      await expect.element(input).toHaveAttribute("aria-expanded", "false");
      await expect.element(input).toHaveValue(picked);
      await expect.element(screen.getByTestId("selection-label")).toHaveTextContent(picked);
      // ui-sdk checks a cancelled change shortly after the key press.
      await sleep(1000);
      expect(errors).toEqual([]);
    } finally {
      window.removeEventListener("error", onError);
    }
  });

  test("Clear empties the field", async () => {
    const screen = await render(<Field fixtures={streetFlow} />);
    const input = screen.getByRole("combobox", { name: "Address" });
    await enter(input, "Vesterbrog");
    await expect.poll(() => screen.getByRole("option").elements()).toHaveLength(33);
    await screen.getByRole("button", { name: "Clear" }).click();
    await expect.element(input).toHaveValue("");
  });

  test("the popup lines up with Control, not the input inside it", async () => {
    const controlRef = createRef<HTMLDivElement>();
    const screen = await render(
      <AddressInput
        client={createClient({ fetch: fixtureFetch("search-vesterbrog") })}
        debounceMs={0}
      >
        <AddressInput.Label>Address</AddressInput.Label>
        <AddressInput.Control
          ref={controlRef}
          data-testid="control"
          // Away from the viewport edge, which the popup keeps a few pixels from.
          style={{ display: "flex", gap: 8, padding: "0 12px", marginLeft: 40, width: "24rem" }}
        >
          <span aria-hidden="true" style={{ width: 16 }} />
          <AddressInput.Input style={{ flex: 1, minWidth: 0 }} />
          <AddressInput.Clear>Clear</AddressInput.Clear>
        </AddressInput.Control>
        <AddressInput.Popup data-testid="popup" style={popupStyle}>
          <AddressInput.List />
        </AddressInput.Popup>
      </AddressInput>,
    );
    const input = screen.getByRole("combobox", { name: "Address" });
    await enter(input, "Vesterbrog");
    await expect.poll(() => screen.getByRole("option").elements()).toHaveLength(33);

    const control = screen.getByTestId("control").element();
    expect(controlRef.current).toBe(control);
    const box = control.getBoundingClientRect();
    // The input starts after the padding and the icon, so lining up with it would be visible.
    expect(input.element().getBoundingClientRect().left - box.left).toBeGreaterThan(20);
    const popup = () => screen.getByTestId("popup").element().getBoundingClientRect();
    await expect.poll(() => edges(popup())).toEqual(edges(box));
  });

  test("without Control, the popup lines up with the input", async () => {
    const screen = await render(
      <AddressInput
        client={createClient({ fetch: fixtureFetch("search-vesterbrog") })}
        debounceMs={0}
      >
        <AddressInput.Label>Address</AddressInput.Label>
        {/* Away from the viewport edge, which the popup keeps a few pixels from. */}
        <AddressInput.Input style={{ marginLeft: 40, width: "20rem" }} />
        <AddressInput.Popup data-testid="popup" style={popupStyle}>
          <AddressInput.List />
        </AddressInput.Popup>
      </AddressInput>,
    );
    const input = screen.getByRole("combobox", { name: "Address" });
    await enter(input, "Vesterbrog");
    await expect.poll(() => screen.getByRole("option").elements()).toHaveLength(33);

    const box = input.element().getBoundingClientRect();
    const popup = () => screen.getByTestId("popup").element().getBoundingClientRect();
    await expect.poll(() => edges(popup())).toEqual(edges(box));
  });

  // A moment after a pick, ui-sdk checks that onOpenChange either let the popup close or
  // cancelled the close. In strict mode a failed check throws outside the test, so catch it here.
  test("a street pick raises no ui-sdk warning", async () => {
    const errors: string[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.message);
    window.addEventListener("error", onError);
    try {
      const screen = await render(<Field fixtures={streetFlow} />);
      const input = screen.getByRole("combobox", { name: "Address" });
      await enter(input, "Vesterbrog");
      await expect.poll(() => screen.getByRole("option").elements()).toHaveLength(33);
      await userEvent.keyboard("{ArrowDown}{Enter}");
      await expect.element(input).toHaveValue("Vesterbrogade , 1620 København V");
      // ui-sdk checks the open state shortly after the press.
      await sleep(1000);
      expect(errors).toEqual([]);
    } finally {
      window.removeEventListener("error", onError);
    }
  });

  test("parts outside AddressInput explain what is wrong", async () => {
    const screen = await render(
      <ErrorBoundary>
        <AddressInput.Input />
      </ErrorBoundary>,
    );
    await expect
      .element(screen.getByRole("alert"))
      .toHaveTextContent("<AddressInput.Input> must be inside <AddressInput>");
  });

  test("hooks given another field's options explain what is wrong", async () => {
    const access = addressInputOptions({ kind: "accessAddress" });
    const delivery = addressInputOptions({
      fields: addressFields().field("line1", "street houseNumber"),
    });
    function ReadsAccess() {
      useAddressInput(access);
      return null;
    }
    function EditsDelivery() {
      useAddressFields(delivery);
      return null;
    }
    const screen = await render(
      <>
        <ErrorBoundary>
          <AddressInput>
            <ReadsAccess />
          </AddressInput>
        </ErrorBoundary>
        <ErrorBoundary>
          <AddressInput fields={addressFields().field("postal", "postalCode city")}>
            <EditsDelivery />
          </AddressInput>
        </ErrorBoundary>
      </>,
    );
    const alerts = screen.getByRole("alert");
    await expect
      .element(alerts.first())
      .toHaveTextContent(
        'useAddressInput() got kind "accessAddress", but its <AddressInput> has "address"',
      );
    await expect
      .element(alerts.nth(1))
      .toHaveTextContent("useAddressFields() got other fields than its <AddressInput> has");
  });

  test("the open list's accessibility tree", async () => {
    const screen = await render(
      <Field
        kind="accessAddress"
        fixtures={["search-access-vesterbrogade-28", "access-address"]}
      />,
    );
    await enter(
      screen.getByRole("combobox", { name: "Address" }),
      "Vesterbrogade 28, 1620 København V",
    );
    await expect.element(screen.getByRole("listbox")).toMatchAriaInlineSnapshot(`
      - listbox "Address":
        - option "Vesterbrogade 28, 1620 København V"
    `);
  });
});

const savedId = "0a3f50a1-919f-32b8-e044-0003ba298018";
const savedLabel = "Vesterbrogade 28, st. 1, 1620 København V";
const otherId = "0a3f50be-ebf7-32b8-e044-0003ba298018";
const otherLabel = "Vesterbrogade 2, Humlum, 7600 Struer";

/** A field whose id lives in state, as a form library keeps it, with buttons that set it. */
function BoundField(props: FieldProps) {
  const [id, setId] = useState(props.addressId ?? "");
  return (
    <>
      <Field {...props} addressId={id} onAddressIdChange={setId} />
      <output data-testid="id">{id || "none"}</output>
      <button type="button" onClick={() => setId(otherId)}>
        Load other
      </button>
      <button type="button" onClick={() => setId("")}>
        Empty
      </button>
    </>
  );
}

/** Errors thrown outside the test, like a failed ui-sdk check in strict mode, until `stop()`. */
function collectErrors() {
  const errors: string[] = [];
  const onError = (event: ErrorEvent) => errors.push(event.message);
  window.addEventListener("error", onError);
  return { errors, stop: () => window.removeEventListener("error", onError) };
}

describe("AddressInput address id", () => {
  test("defaultAddressId fills the field without opening the list or taking focus", async () => {
    const screen = await render(<Field fixtures={["address"]} defaultAddressId={savedId} />);
    const input = screen.getByRole("combobox", { name: "Address" });
    await expect.element(input).toHaveValue(savedLabel);
    await expect.element(input).toHaveAttribute("aria-expanded", "false");
    await expect.element(input).not.toHaveFocus();
    await expect.element(screen.getByTestId("selection")).toHaveTextContent(savedLabel);
  });

  test("defaultAddressId fills the field in StrictMode", async () => {
    const screen = await render(
      <StrictMode>
        <Field fixtures={["address"]} defaultAddressId={savedId} />
      </StrictMode>,
    );
    await expect.element(screen.getByRole("combobox", { name: "Address" })).toHaveValue(savedLabel);
  });

  test("the form submits the text under name and the picked id under idName", async () => {
    const screen = await render(
      <form data-testid="form">
        <Field
          fixtures={["address"]}
          name="adresse"
          idName="adresse_id"
          defaultAddressId={savedId}
        />
      </form>,
    );
    const input = screen.getByRole("combobox", { name: "Address" });
    const form = screen.getByTestId("form").element() as HTMLFormElement;
    await expect.element(input).toHaveValue(savedLabel);
    expect(Object.fromEntries(new FormData(form))).toEqual({
      adresse: savedLabel,
      adresse_id: savedId,
    });

    await enter(input, "Vesterbrogade 28");
    await expect
      .poll(() => Object.fromEntries(new FormData(form)))
      .toEqual({ adresse: "Vesterbrogade 28", adresse_id: "" });
  });

  test("a form reset fills in defaultAddressId again, after an edit and after Clear", async () => {
    const { errors, stop } = collectErrors();
    try {
      const screen = await render(
        <form>
          <Field fixtures={["address"]} defaultAddressId={savedId} />
          <button type="reset">Reset</button>
        </form>,
      );
      const input = screen.getByRole("combobox", { name: "Address" });
      const reset = screen.getByRole("button", { name: "Reset" });
      await expect.element(input).toHaveValue(savedLabel);

      await input.fill("Noget andet");
      await userEvent.keyboard("{Escape}");
      await reset.click();
      await expect.element(input).toHaveValue(savedLabel);

      await screen.getByRole("button", { name: "Clear" }).click();
      await expect.element(input).toHaveValue("");
      await reset.click();
      await expect.element(input).toHaveValue(savedLabel);
      // ui-sdk checks a cancelled change shortly after it.
      await sleep(1000);
      expect(errors).toEqual([]);
    } finally {
      stop();
    }
  });

  test("a form reset without defaultAddressId empties the field", async () => {
    const screen = await render(
      <form>
        <Field fixtures={["address"]} addressId={savedId} />
        <button type="reset">Reset</button>
      </form>,
    );
    const input = screen.getByRole("combobox", { name: "Address" });
    await expect.element(input).toHaveValue(savedLabel);
    await screen.getByRole("button", { name: "Reset" }).click();
    await expect.element(input).toHaveValue("");
  });

  test("addressId fills the field when it changes, and an empty one empties it", async () => {
    const screen = await render(
      <BoundField fixtures={["address", "address-humlum"]} addressId={savedId} />,
    );
    const input = screen.getByRole("combobox", { name: "Address" });
    await expect.element(input).toHaveValue(savedLabel);
    await expect.element(input).not.toHaveFocus();

    await screen.getByRole("button", { name: "Load other" }).click();
    await expect.element(input).toHaveValue(otherLabel);
    await expect.element(input).toHaveAttribute("aria-expanded", "false");
    await expect.element(screen.getByTestId("id")).toHaveTextContent(otherId);

    await screen.getByRole("button", { name: "Empty" }).click();
    await expect.element(input).toHaveValue("");
    await expect.element(screen.getByTestId("selection-label")).toHaveTextContent("none");
  });

  test("onAddressIdChange reports a pick, and an empty id once the text is edited", async () => {
    const changes: [string, Selection | null][] = [];
    const screen = await render(
      <Field
        fixtures={["search-vesterbrogade-28", "address"]}
        onAddressIdChange={(id, selection) => changes.push([id, selection])}
      />,
    );
    const input = screen.getByRole("combobox", { name: "Address" });
    await enter(input, "Vesterbrogade 28, 1620 København V");
    await expect.element(screen.getByRole("option").nth(1)).toHaveTextContent(savedLabel);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await expect.poll(() => changes.map(([id]) => id)).toEqual([savedId]);
    expect(changes[0]?.[1]?.suggestion.label).toBe(savedLabel);

    await userEvent.keyboard("{Backspace}");
    await expect.poll(() => changes.map(([id]) => id)).toEqual([savedId, ""]);
    expect(changes[1]?.[1]).toBeNull();
  });

  test("onAddressIdChange reports a set id once it is filled in", async () => {
    const ids: string[] = [];
    const screen = await render(
      <Field fixtures={["address"]} addressId={savedId} onAddressIdChange={(id) => ids.push(id)} />,
    );
    await expect.element(screen.getByRole("combobox", { name: "Address" })).toHaveValue(savedLabel);
    expect(ids).toEqual([savedId]);
  });

  test("passing the reported id back keeps the text being edited", async () => {
    const screen = await render(<BoundField fixtures={["search-vesterbrogade-28", "address"]} />);
    const input = screen.getByRole("combobox", { name: "Address" });
    await enter(input, "Vesterbrogade 28, 1620 København V");
    await expect.element(screen.getByRole("option").nth(1)).toHaveTextContent(savedLabel);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await expect.element(screen.getByTestId("id")).toHaveTextContent(savedId);

    await userEvent.keyboard("{Backspace}");
    await expect.element(screen.getByTestId("id")).toHaveTextContent("none");
    await sleep(50);
    await expect.element(input).toHaveValue(savedLabel.slice(0, -1));
  });
});

describe("useAddressAutosuggest", () => {
  test("fills from addressId and reports the id", async () => {
    const ids: string[] = [];
    function Bound() {
      const { state } = useAddressAutosuggest({
        client: createClient({ fetch: fixtureFetch("address") }),
        addressId: savedId,
        onAddressIdChange: (id) => ids.push(id),
      });
      return <output data-testid="text">{state.value}</output>;
    }
    const screen = await render(<Bound />);
    await expect.element(screen.getByTestId("text")).toHaveTextContent(savedLabel);
    expect(ids).toEqual([savedId]);
  });

  test("drives any input and moves its caret after a pick", async () => {
    const screen = await render(<CustomUi />);
    const textbox = screen.getByRole("textbox", { name: "Address" });
    const first = screen.getByRole("button").first();
    await enter(textbox, "Vesterbrog");
    await expect.element(first).toHaveTextContent("Vesterbrogade 1620 København V");
    await first.click();
    await expect.element(textbox).toHaveValue("Vesterbrogade , 1620 København V");
    await expect.poll(() => caret(textbox)).toBe(14);
    await expect.element(textbox).toHaveFocus();
  });
});
