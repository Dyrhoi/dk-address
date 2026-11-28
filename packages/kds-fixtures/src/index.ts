// Test helpers that answer KDS requests from recorded responses, shared by every package and block.
import { fixtures, type FixtureName } from "./fixtures.ts";

export type { FixtureName };

/** A response recorded with `bun scripts/probe.ts … --save`. */
export interface Fixture {
  url: string;
  status: number;
  body: unknown;
  note?: string;
}

export function loadFixture(name: FixtureName): Fixture {
  return fixtures[name] as Fixture;
}

export function fixtureResponse(fixture: Fixture): Response {
  if (typeof fixture.body === "string") {
    return new Response(fixture.status === 404 ? null : fixture.body, {
      status: fixture.status,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
  return new Response(JSON.stringify(fixture.body), {
    status: fixture.status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

/** Path plus query params without the token, so recorded and generated URLs compare equal. */
export function requestKey(url: string): string {
  const parsed = new URL(url);
  const params = [...parsed.searchParams.entries()]
    .filter(([key]) => key !== "token")
    .map(([key, value]) => `${key}=${value}`)
    .sort();
  return `${parsed.pathname}?${params.join("&")}`;
}

export type FakeFetch = typeof fetch & { calls: string[] };

/** A fetch that answers from fixtures by URL and records every requested URL. */
export function fixtureFetch(...names: FixtureName[]): FakeFetch {
  const byKey = new Map(
    names.map((name) => {
      const fixture = loadFixture(name);
      return [requestKey(fixture.url), fixture] as const;
    }),
  );
  const calls: string[] = [];
  const fake = async (input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    calls.push(url);
    init?.signal?.throwIfAborted();
    const fixture = byKey.get(requestKey(url));
    if (!fixture) throw new Error(`No fixture for ${requestKey(url)}`);
    return fixtureResponse(fixture);
  };
  return Object.assign(fake, { calls }) as FakeFetch;
}

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A fetch that answers every request with the same JSON body and records URLs. */
export function staticFetch(body: unknown, status = 200): FakeFetch {
  const calls: string[] = [];
  const fake = async (input: string | URL | Request) => {
    calls.push(input instanceof Request ? input.url : String(input));
    return fixtureResponse({ url: "", status, body });
  };
  return Object.assign(fake, { calls }) as FakeFetch;
}
