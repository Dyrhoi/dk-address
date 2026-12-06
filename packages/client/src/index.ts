export {
  createClient,
  DEFAULT_BASE_URL,
  DEFAULT_TOKEN,
  MAX_LIMIT,
  type AdressevaelgerClient,
  type ClientOptions,
  type RequestOptions,
  type SearchOptions,
} from "./client.ts";
export {
  AdressevaelgerError,
  isAbortError,
  toRequestError,
  type AdressevaelgerErrorReason,
  type RequestErrorReason,
} from "./errors.ts";
export {
  normalizeAccessAddress,
  normalizeAddress,
  normalizeStreet,
  normalizeSuggestion,
  suggestionKey,
} from "./normalize.ts";
export { MAX_QUERY_LENGTH, normalizeMunicipalityCode, sanitizeQuery } from "./query.ts";
export type * from "./raw.ts";
export type * from "./types.ts";
