// A static import, so loading the package happens before the test and outside its timeout. If
// the import throws, as it would on a top-level HTMLElement, the whole file fails.
import { expect, test } from "vitest";
import * as web from "../src/index.ts";

test("importing the package on a server defines nothing and doesn't throw", () => {
  expect(typeof web.createClient).toBe("function");
  expect(typeof globalThis.customElements).toBe("undefined");
});
