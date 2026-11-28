/// <reference types="vite/client" />
/**
 * Nothing here renders a Server Component; these check the `"use client"` directives that let
 * one import the package. Verified by hand in a Next.js App Router app.
 */
import { describe, expect, test } from "vitest";

const sources = import.meta.glob<string>("../src/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true,
});

describe("React Server Components", () => {
  test('every module that imports React starts with "use client"', () => {
    const missing = Object.entries(sources)
      .filter(([file, source]) => file !== "../src/index.ts" && source.includes('from "react"'))
      .filter(([, source]) => !source.startsWith('"use client";'))
      .map(([file]) => file);
    expect(missing).toEqual([]);
  });

  test("the entry isn't a client module, so it can put AddressInput's parts together", () => {
    // In a client module, AddressInput would reach the server as one client reference,
    // and AddressInput.Label would be undefined there.
    expect(sources["../src/index.ts"]).toBeDefined();
    expect(sources["../src/index.ts"]).not.toMatch(/^\s*["']use client["']/);
  });
});
