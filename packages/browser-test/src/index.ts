/**
 * Browser tests for React components, in real Chrome via Bun.WebView.
 *
 * A package keeps a test page (`test/browser/index.html` + a scenarios module) that mounts
 * one named scenario per page load. Tests serve that page with `serveTestPage`, open a
 * scenario with `openScenario`, and drive it with real (trusted) clicks and key presses.
 *
 * Chrome: Bun finds an installed Chrome, or set BUN_CHROME_PATH (CI does).
 */
import type { HTMLBundle, Server } from "bun";

export interface TestPage extends AsyncDisposable {
  readonly url: URL;
  stop(): Promise<void>;
}

/** Serve a package's test page (an HTML import). Bun bundles its scripts on the first request. */
export function serveTestPage(page: HTMLBundle): TestPage {
  const server: Server<undefined> = Bun.serve({
    port: 0,
    development: false,
    routes: { "/": page },
  });
  const stop = () => server.stop(true);
  return { url: server.url, stop, [Symbol.asyncDispose]: stop };
}

export interface WaitOptions {
  /** @default 5000 */
  timeout?: number;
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

/** Open `scenario` from the served test page in a fresh Chrome tab. */
export async function openScenario(
  testPage: TestPage,
  scenario: string,
  params: Record<string, string> = {},
): Promise<BrowserPage> {
  // url: false always spawns a fresh headless Chrome, instead of attaching to a Chrome you
  // have open with remote debugging on. The binary is auto-detected, or BUN_CHROME_PATH.
  const view = new Bun.WebView({
    backend: { type: "chrome", url: false },
    width: 1000,
    height: 700,
  });
  const url = new URL(testPage.url);
  url.searchParams.set("scenario", scenario);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  const evaluate = <T>(expression: string) => view.evaluate<T>(expression);

  /** Poll `expression` until `done(value)`; on timeout, report the last value it had. */
  async function poll(
    expression: string,
    done: (value: unknown) => boolean,
    waitingFor: string,
    { timeout = 5000 }: WaitOptions = {},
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
    click: (selector) => view.click(selector, { timeout: 5000 }),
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

  await view.navigate(url.href);
  // mountScenarios sets __scenarioReady once React has committed, or __scenarioError.
  await waitFor("window.__scenarioReady === true || window.__scenarioError", { timeout: 15_000 });
  const error = await evaluate<string | undefined>("window.__scenarioError");
  if (error) {
    view.close();
    throw new Error(error);
  }
  return page;
}
