// Draws each blog cover from src/components/blog/covers.tsx as a social card, 1200 by 630, into
// public/og/<cover>.png: a post with `cover` uses it as its og:image. Run it with
// `bun run covers` after changing a cover. It starts the dev server and screenshots the
// development-only route /og/<cover> in Chrome, in the dark theme.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { blogCoverNames } from "../src/lib/blog";

const root = fileURLToPath(new URL("..", import.meta.url));
const outDir = new URL("../public/og/", import.meta.url);

const server = await createServer({ root, server: { port: 0 }, logLevel: "warn" });
await server.listen();
const origin = server.resolvedUrls?.local[0];
if (!origin) throw new Error("The dev server didn't report a URL.");

// The installed Chrome, as in the tests; CI passes its own in CHROME_PATH.
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" },
);
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    colorScheme: "dark",
  });
  await mkdir(outDir, { recursive: true });
  for (const cover of blogCoverNames) {
    await page.goto(new URL(`og/${cover}`, origin).href, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page
      .locator("#cover")
      .screenshot({ path: fileURLToPath(new URL(`${cover}.png`, outDir)) });
    console.log(`Wrote public/og/${cover}.png`);
  }
} finally {
  await browser.close();
  await server.close();
}
