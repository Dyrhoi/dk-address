export {
  createClient,
  type AddressClient,
  type ClientOptions,
  type RequestOptions,
  type SearchOptions,
} from "./client.ts";
export { AddressClientError, type AddressClientErrorReason } from "./errors.ts";
export { isMunicipalityCode, type MunicipalityCode } from "./municipalities.ts";
export { suggestionKey } from "./normalize.ts";
export type * from "./raw.ts";
export type * from "./types.ts";
