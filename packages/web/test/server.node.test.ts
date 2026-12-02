import { expect, test } from "vitest";

test("importing the package on a server defines nothing and doesn't throw", async () => {
  const web = await import("../src/index.ts");
  expect(typeof web.createClient).toBe("function");
  expect(typeof globalThis.customElements).toBe("undefined");
});
