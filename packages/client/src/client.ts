import { AdressevaelgerError } from "./errors.ts";
import {
  normalizeAccessAddress,
  normalizeAddress,
  normalizeStreet,
  normalizeSuggestion,
} from "./normalize.ts";
import { normalizeMunicipalityCode, sanitizeQuery } from "./query.ts";
import type {
  RawAdresse,
  RawHusnummer,
  RawNavngivenvejpostnummer,
  RawSearchResponse,
} from "./raw.ts";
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
  /** Limit results to these municipalities, e.g. `["0101", "0147"]`. `101` is padded to `"0101"`. */
  municipalityCodes?: readonly (string | number)[];
  /**
   * Include provisional (foreløbige) addresses.
   * @defaultValue `false`
   */
  includeProvisional?: boolean;
}

export interface AdressevaelgerClient {
  /**
   * Free-text phonetic search on `/adresser/soeg`, or `/husnumre/soeg` for `kind: "accessAddress"`.
   * The text is cleaned first: characters other than letters, digits, spaces and `.,'-` become
   * spaces (KDS answers nothing for `&` or HTML), and it's cut to KDS's 73 characters. Returns
   * `[]` without a request when nothing is left.
   */
  search(text: string, options?: SearchOptions): Promise<Suggestion[]>;
  /** One address from `/adresser/{id}`. `null` when KDS has no address with this id. */
  getAddress(id: string, options?: RequestOptions): Promise<Address | null>;
  /** Several addresses from `/adresser?id_lokalids=`, in the order of `ids`. Unknown ids are left out. */
  getAddresses(ids: readonly string[], options?: RequestOptions): Promise<Address[]>;
  /** One access address from `/husnumre/{id}`. `null` when KDS has no access address with this id. */
  getAccessAddress(id: string, options?: RequestOptions): Promise<AccessAddress | null>;
  /** Several access addresses from `/husnumre?id_lokalids=`, in the order of `ids`. Unknown ids are left out. */
  getAccessAddresses(ids: readonly string[], options?: RequestOptions): Promise<AccessAddress[]>;
  /** Every address (floor and door) of one access address, from `/husnumre/{id}/adresser`. */
  getAccessAddressUnits(id: string, options?: RequestOptions): Promise<Address[]>;
  /**
   * A road within one postal area, from `/navngivenvejpostnumre/{id}`. KDS doesn't document this
   * endpoint, but its own component uses it.
   */
  getStreet(id: string, options?: RequestOptions): Promise<Street | null>;
  /**
   * Every access address on a road within one postal area, from
   * `/navngivenvejpostnumre/{id}/husnumre`. KDS doesn't document this endpoint; the address field
   * uses it to match house numbers by prefix, and falls back to KDS's own matches when it fails.
   */
  getStreetAccessAddresses(id: string, options?: RequestOptions): Promise<AccessAddress[]>;
}

type Query = [key: string, value: string][];

/**
 * A typed client for KDS Adressevælger. Works in browsers and on servers. Failed requests reject
 * with an `AdressevaelgerError`.
 *
 * ```ts
 * const kds = createClient();
 * const suggestions = await kds.search("Vesterbrogade 28 1620", { limit: 20 });
 * const address = await kds.getAddress("0a3f50a1-919f-32b8-e044-0003ba298018");
 * ```
 */
export function createClient(options: ClientOptions = {}): AdressevaelgerClient {
  const token = options.token ?? DEFAULT_TOKEN;
  const baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
  const fetchImpl = options.fetch ?? ((input, init) => globalThis.fetch(input, init));

  async function request<T>(
    path: string,
    query: Query,
    signal: AbortSignal | undefined,
  ): Promise<T | null> {
    const withToken: Query = [...query, ["token", token]];
    const params = withToken.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");
    const url = `${baseUrl}/${path}?${params}`;
    const response = await fetchImpl(url, { signal, headers: { accept: "application/json" } });
    if (response.status === 404) return null;
    const text = await response.text();
    if (!response.ok) {
      throw new AdressevaelgerError(
        text.trim() || response.statusText || `HTTP ${response.status}`,
        {
          status: response.status,
          url,
        },
      );
    }
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      throw new AdressevaelgerError(`Expected JSON from KDS, got: ${text.slice(0, 200)}`, {
        status: response.status,
        url,
      });
    }
    const status = (body as { status?: unknown }).status;
    if (status === "fejl") {
      const description = (body as { beskrivelse?: unknown }).beskrivelse;
      throw new AdressevaelgerError(
        typeof description === "string" ? description : "KDS returned an error",
        {
          status: response.status,
          url,
        },
      );
    }
    return body as T;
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
        query.push([
          "kommunekode",
          searchOptions.municipalityCodes.map(normalizeMunicipalityCode).join(","),
        ]);
      }
      if (searchOptions.includeProvisional) query.push(["medtagforeloebige", "true"]);
      const collection = (searchOptions.kind ?? "address") === "address" ? "adresser" : "husnumre";
      const body = await request<RawSearchResponse>(
        `${collection}/soeg`,
        query,
        searchOptions.signal,
      );
      return (body?.fund ?? []).flatMap((hit) => normalizeSuggestion(hit) ?? []);
    },

    async getAddress(id, requestOptions = {}) {
      const body = await request<{ adresse: RawAdresse }>(
        `adresser/${encodeURIComponent(id)}`,
        [],
        requestOptions.signal,
      );
      return body ? normalizeAddress(body.adresse) : null;
    },

    async getAddresses(ids, requestOptions = {}) {
      if (ids.length === 0) return [];
      const body = await request<{ adresser: RawAdresse[] }>(
        "adresser",
        [["id_lokalids", ids.join(",")]],
        requestOptions.signal,
      );
      return orderByIds((body?.adresser ?? []).map(normalizeAddress), ids);
    },

    async getAccessAddress(id, requestOptions = {}) {
      const body = await request<{ husnummer: RawHusnummer }>(
        `husnumre/${encodeURIComponent(id)}`,
        [],
        requestOptions.signal,
      );
      return body ? normalizeAccessAddress(body.husnummer) : null;
    },

    async getAccessAddresses(ids, requestOptions = {}) {
      if (ids.length === 0) return [];
      const body = await request<{ husnumre: RawHusnummer[] }>(
        "husnumre",
        [["id_lokalids", ids.join(",")]],
        requestOptions.signal,
      );
      return orderByIds((body?.husnumre ?? []).map(normalizeAccessAddress), ids);
    },

    async getAccessAddressUnits(id, requestOptions = {}) {
      const body = await request<{ adresser: RawAdresse[] }>(
        `husnumre/${encodeURIComponent(id)}/adresser`,
        [],
        requestOptions.signal,
      );
      return (body?.adresser ?? []).map(normalizeAddress);
    },

    async getStreet(id, requestOptions = {}) {
      const body = await request<{ navngivenvejpostnummer: RawNavngivenvejpostnummer }>(
        `navngivenvejpostnumre/${encodeURIComponent(id)}`,
        [],
        requestOptions.signal,
      );
      return body ? normalizeStreet(body.navngivenvejpostnummer) : null;
    },

    async getStreetAccessAddresses(id, requestOptions = {}) {
      const body = await request<{ husnumre: RawHusnummer[] }>(
        `navngivenvejpostnumre/${encodeURIComponent(id)}/husnumre`,
        [],
        requestOptions.signal,
      );
      return (body?.husnumre ?? []).map(normalizeAccessAddress);
    },
  };
}
