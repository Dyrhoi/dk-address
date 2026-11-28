import { browserTest } from "@repo/vitest-config";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["test/**/*.test.tsx"], ...browserTest(playwright) },
});
