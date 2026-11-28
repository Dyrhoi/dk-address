/**
 * Shared Vitest settings for tests that render React in real Chrome (Vitest browser mode).
 *
 * Each package passes `playwright` from its own `@vitest/browser-playwright`, so the provider
 * always comes from the same install as the package's Vitest.
 */
import { fileURLToPath } from "node:url";
import type { playwright as playwrightProvider } from "@vitest/browser-playwright";
import type { TestProjectInlineConfiguration } from "vitest/config";

type TestOptions = NonNullable<TestProjectInlineConfiguration["test"]>;

// CI pins Chrome and passes its path. Locally, Playwright uses the installed Chrome, so no
// browser is downloaded either way.
const chromePath = process.env.CHROME_PATH;

export function browserTest(playwright: typeof playwrightProvider) {
  return {
    setupFiles: [fileURLToPath(new URL("./setup.ts", import.meta.url))],
    // expect.element retries until the test timeout (15 s by default in browser mode), and
    // expect.poll for 1 s. Fail a stuck wait after a few seconds instead.
    testTimeout: 5000,
    expect: { poll: { timeout: 3000 } },
    browser: {
      enabled: true,
      // `bun run test -- --browser.headless=false` shows the browser, for debugging.
      headless: true,
      viewport: { width: 1000, height: 700 },
      provider: playwright({
        launchOptions: chromePath ? { executablePath: chromePath } : { channel: "chrome" },
      }),
      instances: [{ browser: "chromium" }],
    },
  } satisfies TestOptions;
}
