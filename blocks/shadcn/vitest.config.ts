import { fileURLToPath } from "node:url";
import { browserTest } from "@repo/vitest-config";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tailwindcss()],
  // The `@/` alias from tsconfig.json's `paths`, which Bun reads on its own and Vite doesn't.
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["test/**/*.test.tsx"], ...browserTest(playwright) },
});
