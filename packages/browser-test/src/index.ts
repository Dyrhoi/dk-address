/**
 * Browser tests for React components, in real Chrome via Bun.WebView.
 *
 * A package keeps a test page (`test/browser/index.html` + a scenarios module) that mounts
 * one named scenario per page load. A test file calls `testPage(page)` once, then opens a
 * scenario per test with `open()` and drives it with real (trusted) clicks and key presses.
 *
 * Chrome: Bun finds an installed Chrome, or set BUN_CHROME_PATH (CI does).
 */
import { afterAll, beforeAll } from "bun:test";
import type { HTMLBundle, Server } from "bun";

/** Default for every wait. Below bun test's 5 s per-test timeout, so a stuck wait fails with its own message. */
const WAIT_TIMEOUT = 3000;

export interface WaitOptions {
  /** @default 3000 */
  timeout?: number;
}

export interface TestPageOptions {
  /**
   * Time for the one-off setup: bundling the page and starting Chrome. Kept out of the
   * tests' own timeouts, since a cold start (first run after boot, a busy CI runner) can
   * take several seconds.
   * @default 60_000
   */
  setupTimeout?: number;
}

export interface TestPage {
  /** Open `scenario` in a fresh tab. Call it inside a test, with `await using`. */
  open(scenario: string, params?: Record<string, string>): Promise<BrowserPage>;
}

// url: false always spawns a fresh headless Chrome, instead of attaching to a Chrome you
// have open with remote debugging on. The binary is auto-detected, or BUN_CHROME_PATH.
const newView = () =>
  new Bun.WebView({ backend: { type: "chrome", url: false }, width: 1000, height: 700 });

/**
 * Serve a package's test page (an HTML import) for the tests in this file. Registers
 * `beforeAll`, which bundles the page and starts Chrome, and `afterAll`, which stops both.
 */
export function testPage(
  page: HTMLBundle,
  { setupTimeout = 60_000 }: TestPageOptions = {},
): TestPage {
  let server: Server<undefined> | undefined;
  let warm: Bun.WebView | undefined;

  beforeAll(
    async () => {
      server = Bun.serve({ port: 0, development: false, routes: { "/": page } });
      // Bun bundles the page on its first request; do that here rather than in the first test.
      const response = await fetch(server.url);
      if (!response.ok) throw new Error(`Test page failed to build: ${await response.text()}`);
      // Chrome starts with the first view and lives as long as one is open. Keep this one
      // open so every test only opens a tab.
      warm = newView();
      await warm.navigate("about:blank");
    },
    { timeout: setupTimeout },
  );

  afterAll(async () => {
    warm?.close();
    await server?.stop(true);
  });

  return {
    open(scenario, params = {}) {
      if (!server) throw new Error("testPage(): open() ran before setup. Call it inside a test.");
      const url = new URL(server.url);
      url.searchParams.set("scenario", scenario);
      for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
      return openScenario(url);
    },
  };
}

export interface BrowserPage extends AsyncDisposable {
  /** The underlying view, for anything the helpers don't cover (e.g. `cdp`, `screenshot`). */
  readonly view: Bun.WebView;
  /** Evaluate a JavaScript expression in the page. Promises are awaited. */
  evaluate<T>(expression: string): Promise<T>;
  /** Poll a JavaScript expression until it is truthy. */
  waitFor(expression: string, options?: WaitOptions): Promise<void>;
  /** Wait until exactly `count` elements match `selector`. */
  waitForCount(selector: string, count: number, options?: WaitOptions): Promise<void>;
  /** Wait until the element's `value` equals `value`. */
  waitForValue(selector: string, value: string, options?: WaitOptions): Promise<void>;
  /** Wait for the element, then click its centre with real pointer events. */
  click(selector: string): Promise<void>;
  /** Insert text into the focused element. Fires `input`, not `keydown`; use `press` for keys. */
  type(text: string): Promise<void>;
  /** Press a key with real (trusted) key events. */
  press(key: Bun.WebView.VirtualKey | (string & {})): Promise<void>;
  value(selector: string): Promise<string | null>;
  /** `selectionStart` of an input. */
  caret(selector: string): Promise<number | null>;
  count(selector: string): Promise<number>;
  text(selector: string): Promise<string | null>;
  attribute(selector: string, name: string): Promise<string | null>;
  close(): void;
}

const query = (selector: string) => `document.querySelector(${JSON.stringify(selector)})`;

async function openScenario(url: URL): Promise<BrowserPage> {
  const view = newView();
  const evaluate = <T>(expression: string) => view.evaluate<T>(expression);

  /** Poll `expression` until `done(value)`; on timeout, report the last value it had. */
  async function poll(
    expression: string,
    done: (value: unknown) => boolean,
    waitingFor: string,
    { timeout = WAIT_TIMEOUT }: WaitOptions = {},
  ): Promise<void> {
    const started = Date.now();
    let last: unknown;
    while (Date.now() - started < timeout) {
      last = await evaluate<unknown>(expression);
      if (done(last)) return;
      await Bun.sleep(20);
    }
    throw new Error(
      `Timed out after ${timeout} ms waiting for ${waitingFor} (last value: ${JSON.stringify(last)})`,
    );
  }

  const waitFor = (expression: string, options?: WaitOptions) =>
    poll(expression, Boolean, expression, options);

  const page: BrowserPage = {
    view,
    evaluate,
    waitFor,
    waitForCount: (selector, count, options) =>
      poll(
        `document.querySelectorAll(${JSON.stringify(selector)}).length`,
        (value) => value === count,
        `${count} × ${selector}`,
        options,
      ),
    waitForValue: (selector, value, options) =>
      poll(
        `${query(selector)}?.value ?? null`,
        (actual) => actual === value,
        `${selector} value ${JSON.stringify(value)}`,
        options,
      ),
    click: (selector) => view.click(selector, { timeout: WAIT_TIMEOUT }),
    type: (text) => view.type(text),
    press: (key) => view.press(key),
    value: (selector) => evaluate(`${query(selector)}?.value ?? null`),
    caret: (selector) => evaluate(`${query(selector)}?.selectionStart ?? null`),
    count: (selector) => evaluate(`document.querySelectorAll(${JSON.stringify(selector)}).length`),
    text: (selector) => evaluate(`${query(selector)}?.textContent ?? null`),
    attribute: (selector, name) =>
      evaluate(`${query(selector)}?.getAttribute(${JSON.stringify(name)}) ?? null`),
    close: () => view.close(),
    [Symbol.asyncDispose]: async () => view.close(),
  };

  try {
    await view.navigate(url.href);
    // mountScenarios sets __scenarioReady once React has committed, or __scenarioError.
    await waitFor("window.__scenarioReady === true || window.__scenarioError");
    const error = await evaluate<string | undefined>("window.__scenarioError");
    if (error) throw new Error(error);
  } catch (error) {
    view.close();
    throw error;
  }
  return page;
}
