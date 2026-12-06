import { AddressClientError, isAbortError } from "./errors.ts";
import {
  list,
  normalizeAccessAddress,
  normalizeAddress,
  normalizeSearchResponse,
  normalizeStreet,
  object,
  ShapeError,
} from "./normalize.ts";
import { parseUuid } from "./ids.ts";
import { isMunicipalityCode, type MunicipalityCode } from "./municipalities.ts";
import { sanitizeQuery } from "./query.ts";
import type { AccessAddress, Address, SearchKind, Street, Suggestion } from "./types.ts";

/** KDS asks everyone to use this token until user management launches (expected around 2027). */
export const DEFAULT_TOKEN = "adressevaelger123";
export const DEFAULT_BASE_URL = "https://adressevaelger.dk";
/** KDS caps `maksimum` at 200 and defaults to 100. */
export const MAX_LIMIT = 200;

export interface ClientOptions {
  /**
   * At least 10 characters.
   * @defaultValue `"adressevaelger123"`, the token KDS asks everyone to share until user management arrives
   */
  token?: string;
  /**
   * Where KDS Adressevælger answers, e.g. a proxy of your own.
   * @defaultValue `"https://adressevaelger.dk"`
   */
  baseUrl?: string;
  /**
   * Custom fetch, e.g. for tests or a proxy.
   * @defaultValue `globalThis.fetch`
   */
  fetch?: typeof fetch;
}

export interface RequestOptions {
  /** Cancels the request. The call then rejects with an `AbortError`. */
  signal?: AbortSignal;
}

/** Read the field `key` of a response with `read`. */
function one<T>(key: string, read: (raw: unknown, path: string) => T) {
  return (body: unknown) => read(object(body, "response")[key], key);
}

/** Read each item of the list `key` of a response with `read`. */
function many<T>(key: string, read: (raw: unknown, path: string) => T) {
  return (body: unknown) =>
    list(object(body, "response")[key], key).map((item, index) => read(item, `${key}[${index}]`));
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export interface SearchOptions extends RequestOptions {
  /**
   * `address` searches full addresses down to floor and door; `accessAddress` stops at house numbers.
   * @defaultValue `"address"`
   */
  kind?: SearchKind;
  /**
   * The most suggestions, from 1 to 200.
   * @defaultValue `100`, KDS's own default
   */
  limit?: number;
  /**
   * Limit results to these municipalities, e.g. `["0101", "0147"]`.
   * @remarks `MunicipalityCode[]`
   * @fumadocsType `readonly MunicipalityCode[]`
   */
  municipalityCodes?: readonly MunicipalityCode[];
  /**
   * Include provisional (foreløbige) addresses.
   * @defaultValue `false`
   */
  includeProvisional?: boolean;
}

/**
 * Calls KDS Adressevælger. Every method rejects with an `AddressClientError` when the request
 * fails (`reason` is `network`, `rejected` or `invalid-response`), or with an `AbortError` when
 * its `signal` aborts. A lookup of one item also rejects when KDS has nothing with its id
 * (`not-found`), while a list comes back empty. A client of your own should do the same.
 */
export interface AddressClient {
  /**
   * Free-text phonetic search on `/adresser/soeg`, or `/husnumre/soeg` for `kind: "accessAddress"`.
   * The text is cleaned first: characters other than letters, digits, spaces and `.,'-` become
   * spaces (KDS answers nothing for `&` or HTML), and it's cut to KDS's 73 characters. Returns
   * `[]` without a request when nothing is left. Rejects with a `RangeError` for a `limit` or
   * municipality code KDS wouldn't take.
   */
  search(text: string, options?: SearchOptions): Promise<Suggestion[]>;
  /**
   * One address from `/adresser/{id}`. Rejects with `not-found` when KDS has no address with
   * this id, and without a request when it isn't a UUID.
   */
  getAddress(id: string, options?: RequestOptions): Promise<Address>;
  /**
   * Several addresses from `/adresser?id_lokalids=`, in the order of `ids`. Unknown ids and ones
   * that aren't UUIDs are left out.
   */
  getAddresses(ids: readonly string[], options?: RequestOptions): Promise<Address[]>;
  /**
   * One access address from `/husnumre/{id}`. Rejects with `not-found` when KDS has no access
   * address with this id, and without a request when it isn't a UUID.
   */
  getAccessAddress(id: string, options?: RequestOptions): Promise<AccessAddress>;
  /**
   * Several access addresses from `/husnumre?id_lokalids=`, in the order of `ids`. Unknown ids and
   * ones that aren't UUIDs are left out.
   */
  getAccessAddresses(ids: readonly string[], options?: RequestOptions): Promise<AccessAddress[]>;
  /**
   * Every address (floor and door) of one access address, from `/husnumre/{id}/adresser`. `[]`
   * for an unknown id.
   */
  getAccessAddressUnits(id: string, options?: RequestOptions): Promise<Address[]>;
  /**
   * A road within one postal area, from `/navngivenvejpostnumre/{id}`. KDS doesn't document this
   * endpoint, but its own component uses it. Rejects with `not-found` for an unknown id.
   */
  getStreet(id: string, options?: RequestOptions): Promise<Street>;
  /**
   * Every access address on a road within one postal area, from
   * `/navngivenvejpostnumre/{id}/husnumre`. KDS doesn't document this endpoint; the address field
   * uses it to match house numbers by prefix, and falls back to KDS's own matches when it fails.
   * `[]` for an unknown id.
   */
  getStreetAccessAddresses(id: string, options?: RequestOptions): Promise<AccessAddress[]>;
}

type Query = [key: string, value: string][];

/**
 * A typed client for KDS Adressevælger. Works in browsers and on servers. Failed requests reject
 * with an `AddressClientError`; a list that finds nothing comes back empty.
 *
 * ```ts
 * const kds = createClient();
 * const suggestions = await kds.search("Vesterbrogade 28 1620", { limit: 20 });
 * const address = await kds.getAddress("0a3f50a1-919f-32b8-e044-0003ba298018");
 * ```
 */
export function createClient(options: ClientOptions = {}): AddressClient {
  const token = options.token ?? DEFAULT_TOKEN;
  const baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
  const fetchImpl = options.fetch ?? ((input, init) => globalThis.fetch(input, init));

  /**
   * Call KDS and read its answer with `read`. `null` for a 404, which is how KDS says it has
   * nothing with an id: a list reads it as empty, and a lookup of one item as `not-found`.
   */
  async function request<T>(
    path: string,
    query: Query,
    signal: AbortSignal | undefined,
    read: (body: unknown) => T,
  ): Promise<T | null> {
    const withToken: Query = [...query, ["token", token]];
    const params = withToken.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");
    const url = `${baseUrl}/${path}?${params}`;
    let response: Response;
    let text: string;
    try {
      response = await fetchImpl(url, { signal, headers: { accept: "application/json" } });
      if (response.status === 404) return null;
      text = await response.text();
    } catch (error) {
      if (isAbortError(error)) throw error;
      throw new AddressClientError(messageOf(error), {
        reason: "network",
        status: null,
        url,
        cause: error,
      });
    }
    const { status } = response;
    if (!response.ok) {
      throw new AddressClientError(text.trim() || response.statusText || `HTTP ${status}`, {
        reason: "rejected",
        status,
        url,
      });
    }
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      throw new AddressClientError(`Expected JSON from KDS, got: ${text.slice(0, 200)}`, {
        reason: "invalid-response",
        status,
        url,
      });
    }
    if (typeof body === "object" && body !== null && "status" in body && body.status === "fejl") {
      const description = "beskrivelse" in body ? body.beskrivelse : undefined;
      throw new AddressClientError(
        typeof description === "string" ? description : "KDS returned an error",
        { reason: "rejected", status, url },
      );
    }
    try {
      return read(body);
    } catch (error) {
      if (!(error instanceof ShapeError)) throw error;
      throw new AddressClientError(
        `KDS answered in a shape the client can't read: ${error.message}`,
        {
          reason: "invalid-response",
          status,
          url,
          cause: error,
        },
      );
    }
  }

  /** `id` as KDS writes it, or a `not-found` error for one that isn't a UUID, without asking KDS. */
  function uuidOrThrow(id: string): string {
    const uuid = parseUuid(id);
    if (uuid) return uuid;
    throw new AddressClientError(`Not a UUID: ${JSON.stringify(id)}`, {
      reason: "not-found",
      status: null,
      url: null,
    });
  }

  /** The one item at `path`, or a `not-found` error for KDS' 404. */
  async function requestOne<T>(
    path: string,
    signal: AbortSignal | undefined,
    read: (body: unknown) => T,
  ): Promise<T> {
    const item = await request(path, [], signal, read);
    if (item !== null) return item;
    throw new AddressClientError(`KDS has nothing at /${path}`, {
      reason: "not-found",
      status: 404,
      url: `${baseUrl}/${path}?token=${token}`,
    });
  }

  /** `ids` as KDS writes them, leaving out any that aren't UUIDs. */
  function uuids(ids: readonly string[]): string[] {
    return ids.flatMap((id) => parseUuid(id) ?? []);
  }

  function orderByIds<T extends { id: string }>(items: T[], ids: readonly string[]): T[] {
    const byId = new Map(items.map((item) => [item.id, item]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }

  return {
    async search(text, searchOptions = {}) {
      const tekst = sanitizeQuery(text);
      if (!tekst) return [];
      const query: Query = [["tekst", tekst]];
      if (searchOptions.limit !== undefined) {
        const { limit } = searchOptions;
        if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
          throw new RangeError(`limit must be an integer from 1 to ${MAX_LIMIT}, got ${limit}`);
        }
        query.push(["maksimum", String(limit)]);
      }
      if (searchOptions.municipalityCodes?.length) {
        const codes = searchOptions.municipalityCodes;
        const unknown = codes.find((code) => !isMunicipalityCode(code));
        if (unknown !== undefined) {
          throw new RangeError(`Not a municipality code: ${JSON.stringify(unknown)}`);
        }
        query.push(["kommunekode", codes.join(",")]);
      }
      if (searchOptions.includeProvisional) query.push(["medtagforeloebige", "true"]);
      const collection = (searchOptions.kind ?? "address") === "address" ? "adresser" : "husnumre";
      const suggestions = await request(
        `${collection}/soeg`,
        query,
        searchOptions.signal,
        normalizeSearchResponse,
      );
      return suggestions ?? [];
    },

    async getAddress(id, { signal } = {}) {
      const path = `adresser/${uuidOrThrow(id)}`;
      return requestOne(path, signal, one("adresse", normalizeAddress));
    },

    async getAddresses(ids, { signal } = {}) {
      const wanted = uuids(ids);
      if (wanted.length === 0) return [];
      const query: Query = [["id_lokalids", wanted.join(",")]];
      const addresses = await request(
        "adresser",
        query,
        signal,
        many("adresser", normalizeAddress),
      );
      // KDS answers 404 when it knows none of the ids.
      return orderByIds(addresses ?? [], wanted);
    },

    async getAccessAddress(id, { signal } = {}) {
      const path = `husnumre/${uuidOrThrow(id)}`;
      return requestOne(path, signal, one("husnummer", normalizeAccessAddress));
    },

    async getAccessAddresses(ids, { signal } = {}) {
      const wanted = uuids(ids);
      if (wanted.length === 0) return [];
      const query: Query = [["id_lokalids", wanted.join(",")]];
      const read = many("husnumre", normalizeAccessAddress);
      return orderByIds((await request("husnumre", query, signal, read)) ?? [], wanted);
    },

    async getAccessAddressUnits(id, { signal } = {}) {
      const uuid = parseUuid(id);
      if (!uuid) return [];
      const read = many("adresser", normalizeAddress);
      return (await request(`husnumre/${uuid}/adresser`, [], signal, read)) ?? [];
    },

    async getStreet(id, { signal } = {}) {
      const path = `navngivenvejpostnumre/${uuidOrThrow(id)}`;
      return requestOne(path, signal, one("navngivenvejpostnummer", normalizeStreet));
    },

    async getStreetAccessAddresses(id, { signal } = {}) {
      const uuid = parseUuid(id);
      if (!uuid) return [];
      const read = many("husnumre", normalizeAccessAddress);
      return (await request(`navngivenvejpostnumre/${uuid}/husnumre`, [], signal, read)) ?? [];
    },
  };
}
