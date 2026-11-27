import type { RawAdresse, RawHusnummer, RawNavngivenvejpostnummer } from "./raw.ts";

/**
 * What to search for.
 * - `address`: a full address down to floor and door (KDS "adresse", `/adresser`).
 * - `accessAddress`: a house number / entrance (KDS "husnummer" or "adgangsadresse", `/husnumre`).
 */
export type SearchKind = "address" | "accessAddress";

/** A road name with no postal area yet (KDS `vejnavn`). Has no id. */
export interface StreetNameSuggestion {
  type: "streetName";
  label: string;
  streetName: string;
}

/** A road name plus house number across postal areas (KDS `vejnavnhusnummer`). Has no id. */
export interface StreetNameNumberSuggestion {
  type: "streetNameNumber";
  label: string;
  streetName: string;
  houseNumber: string;
}

/** A road within one postal area (KDS `navngivenvejpostnummer`). */
export interface StreetSuggestion {
  type: "street";
  id: string;
  label: string;
  streetName: string;
  postalCode: string;
  postalDistrict: string;
  accessAddressCount: number;
}

/** A house number / entrance (KDS `husnummer`). Final when searching access addresses. */
export interface AccessAddressSuggestion {
  type: "accessAddress";
  id: string;
  label: string;
  streetName: string;
  houseNumber: string;
}

/** A full address (KDS `adresse`). Final when searching addresses. */
export interface AddressSuggestion {
  type: "address";
  id: string;
  label: string;
  accessAddressId: string;
}

export type Suggestion =
  | StreetNameSuggestion
  | StreetNameNumberSuggestion
  | StreetSuggestion
  | AccessAddressSuggestion
  | AddressSuggestion;

export type SuggestionType = Suggestion["type"];

/** Start and end of an object's current version, as registered in DAR. */
export interface Validity {
  validFrom: string | null;
  validTo: string | null;
  registeredFrom: string | null;
  registeredTo: string | null;
}

/** A point in ETRS89 / UTM zone 32N, the only coordinate system KDS returns. */
export interface Position {
  x: number;
  y: number;
  crs: "EPSG:25832";
}

export interface PostalCode {
  id: string;
  code: string;
  name: string;
}

export interface AccessAddress extends Validity {
  type: "accessAddress";
  id: string;
  /** e.g. `Vesterbrogade 28, 1620 København V` */
  label: string;
  houseNumber: string;
  streetName: string;
  /** DAR status code, e.g. `"3"`. KDS does not document the values. */
  statusCode: string;
  position: Position | null;
  postalCode: PostalCode;
  /** 4-digit municipality code, e.g. `"0101"`. */
  municipalityCode: string | null;
  /** 4-digit road code within the municipality. */
  roadCode: string | null;
  /** Id of the road within its postal area. Matches `Street.id` and `StreetSuggestion.id`. */
  streetId: string | null;
  /** Id of the named road across postal areas (DAR NavngivenVej). */
  namedRoadId: string | null;
  supplementaryTownName: string | null;
  raw: RawHusnummer;
}

export interface Address extends Validity {
  type: "address";
  id: string;
  /** e.g. `Vesterbrogade 28, st. 1, 1620 København V` */
  label: string;
  /** e.g. `"st"`, `"1"`, `"kl"`. */
  floor: string | null;
  /** e.g. `"tv"`, `"th"`, `"1"`. */
  door: string | null;
  statusCode: string;
  accessAddress: AccessAddress;
  raw: RawAdresse;
}

export interface Street {
  type: "street";
  id: string;
  /** e.g. `Vesterbrogade 1620 København V` */
  label: string;
  streetName: string;
  postalCode: string;
  postalDistrict: string;
  postalCodeId: string;
  accessAddressCount: number;
  geometry: {
    type: "MultiLineString";
    coordinates: [number, number][][];
    crs: "EPSG:25832";
  } | null;
  raw: RawNavngivenvejpostnummer;
}
