import { browserTest } from "@repo/vitest-config";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "browser",
          include: ["test/**/*.test.ts"],
          exclude: ["test/**/*.node.test.ts"],
          ...browserTest(playwright),
        },
      },
      // Server-rendered pages import the package too, with no DOM.
      { test: { name: "node", include: ["test/**/*.node.test.ts"], environment: "node" } },
    ],
  },
});
