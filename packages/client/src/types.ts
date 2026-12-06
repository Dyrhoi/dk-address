import type { RawAdresse, RawHusnummer, RawNavngivenvejpostnummer } from "./raw.ts";

/**
 * What to search for.
 * - `address`: a full address down to floor and door (KDS "adresse", `/adresser`).
 * - `accessAddress`: a house number / entrance (KDS "husnummer" or "adgangsadresse", `/husnumre`).
 */
export type SearchKind = "address" | "accessAddress";

/** A postal code and its name, e.g. `1620 København V`. */
export interface PostalArea {
  /** 4-digit postal code, e.g. `"1620"`. */
  code: string;
  /** The postal code's name, e.g. `"København V"`. */
  name: string;
}

/** A road name with no postal area yet (KDS `vejnavn`). Has no id. */
export interface StreetNameSuggestion {
  /** Tells the types apart. */
  type: "streetName";
  /** The text to show, e.g. `Vesterbrogade`. */
  label: string;
  /** The street's name, e.g. `"Vesterbrogade"`. */
  streetName: string;
}

/** A road name plus house number across postal areas (KDS `vejnavnhusnummer`). Has no id. */
export interface StreetNameNumberSuggestion {
  /** Tells the types apart. */
  type: "streetNameNumber";
  /** The text to show, e.g. `Vesterbrogade 28`. */
  label: string;
  /** The street's name, e.g. `"Vesterbrogade"`. */
  streetName: string;
  /** The house number with its letter, e.g. `"28"` or `"2A"`. */
  houseNumber: string;
}

/** A road within one postal area (KDS `navngivenvejpostnummer`). */
export interface StreetSuggestion {
  /** Tells the types apart. */
  type: "street";
  /** The road's id within its postal area. Matches `Street.id` and `Place.streetId`. */
  id: string;
  /** The text to show, e.g. `Vesterbrogade 1620 København V`. */
  label: string;
  /** The street's name, e.g. `"Vesterbrogade"`. */
  streetName: string;
  /** The postal code and its name. */
  postal: PostalArea;
  /** How many access addresses the road has, as KDS counts them. */
  accessAddressCount: number;
}

/** A house number / entrance (KDS `husnummer`). Final when searching access addresses. */
export interface AccessAddressSuggestion {
  /** Tells the types apart. */
  type: "accessAddress";
  /** The access address's id, for `getAccessAddress`. */
  id: string;
  /** The text to show, e.g. `Vesterbrogade 28, 1620 København V`. */
  label: string;
  /** The street's name, e.g. `"Vesterbrogade"`. */
  streetName: string;
  /** The house number with its letter, e.g. `"28"` or `"2A"`. */
  houseNumber: string;
}

/** A full address (KDS `adresse`). Final when searching addresses. */
export interface AddressSuggestion {
  /** Tells the types apart. */
  type: "address";
  /** The address's id, for `getAddress`. */
  id: string;
  /** The text to show, e.g. `Vesterbrogade 28, st. 1, 1620 København V`. */
  label: string;
  /** The id of the access address (house number) the address belongs to. */
  accessAddressId: string;
}

/** One search result. `type` tells them apart, and whether picking it finishes the search. */
export type Suggestion =
  | StreetNameSuggestion
  | StreetNameNumberSuggestion
  | StreetSuggestion
  | AccessAddressSuggestion
  | AddressSuggestion;

export type SuggestionType = Suggestion["type"];

/** Start and end of an object's current version, as registered in DAR. */
export interface Validity {
  /** When this version took effect, as an ISO date-time. */
  validFrom: string | null;
  /** When this version stopped being in effect, or `null` while it is. */
  validTo: string | null;
  /** When DAR registered this version. */
  registeredFrom: string | null;
  /** When DAR registered its end, or `null` while it's current. */
  registeredTo: string | null;
}

/** A point in ETRS89 / UTM zone 32N, the only coordinate system KDS returns. */
export interface Position {
  /** Easting in metres. */
  x: number;
  /** Northing in metres. */
  y: number;
  /** The coordinate system, ETRS89 / UTM zone 32N. */
  crs: "EPSG:25832";
}

/**
 * Where an address is: what an `Address` and an `AccessAddress` have in common. Read these on
 * either without checking `type` first.
 */
export interface Place {
  /** The street's name, e.g. `"Vesterbrogade"`. */
  streetName: string;
  /** The house number with its letter, e.g. `"28"` or `"2A"`. */
  houseNumber: string;
  /** A village or area name some addresses carry between the street and the postal code, e.g. `"Humlum"`. */
  supplementaryTownName: string | null;
  /** The postal code and its name. */
  postal: PostalArea;
  /** 4-digit municipality code, e.g. `"0101"`. */
  municipalityCode: string | null;
  /** 4-digit road code within the municipality. */
  roadCode: string | null;
  /** Id of the road within its postal area. Matches `Street.id` and `StreetSuggestion.id`. */
  streetId: string | null;
  /** Id of the named road across postal areas (DAR NavngivenVej). */
  namedRoadId: string | null;
  /** The entrance's position, or `null` when DAR has none. */
  position: Position | null;
}

/** A house number / entrance (DAR "husnummer", also called "adgangsadresse"). */
export interface AccessAddress extends Place, Validity {
  /** Tells the types apart. */
  type: "accessAddress";
  /** DAR's id for the access address, for `getAccessAddress`. */
  id: string;
  /** e.g. `Vesterbrogade 28, 1620 København V` */
  label: string;
  /** DAR status code, e.g. `"3"`. KDS does not document the values. */
  statusCode: string;
  /** KDS's object, as it came. */
  raw: RawHusnummer;
}

/** A full address down to floor and door (DAR "adresse"). */
export interface Address extends Place, Validity {
  /** Tells the types apart. */
  type: "address";
  /** DAR's id for the address. Store it to look the address up again, or to fill the field with `selectById`. */
  id: string;
  /** e.g. `Vesterbrogade 28, st. 1, 1620 København V` */
  label: string;
  /** e.g. `"st"`, `"1"`, `"kl"`. */
  floor: string | null;
  /** e.g. `"tv"`, `"th"`, `"1"`. */
  door: string | null;
  /** The id of the access address (house number) the address belongs to, for `getAccessAddress`. */
  accessAddressId: string;
  /** DAR status code, e.g. `"3"`. KDS does not document the values. */
  statusCode: string;
  /** KDS's object, as it came. The access address is in `raw.husnummer`. */
  raw: RawAdresse;
}

/** The road's line, in the same coordinate system as `Position`. */
export interface StreetGeometry {
  type: "MultiLineString";
  coordinates: [number, number][][];
  crs: "EPSG:25832";
}

/** A road within one postal area (DAR "navngivenvejpostnummer"). */
export interface Street {
  /** Tells the types apart. */
  type: "street";
  /** Matches `StreetSuggestion.id` and `Place.streetId`. */
  id: string;
  /** e.g. `Vesterbrogade 1620 København V` */
  label: string;
  /** The street's name, e.g. `"Vesterbrogade"`. */
  streetName: string;
  /** The postal code and its name. */
  postal: PostalArea;
  /** How many access addresses the road has, as KDS counts them. */
  accessAddressCount: number;
  /** The road's line, or `null` when DAR has none. */
  geometry: StreetGeometry | null;
  /** KDS's object, as it came. */
  raw: RawNavngivenvejpostnummer;
}
