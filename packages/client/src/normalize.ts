import type { RawAdresse, RawHusnummer, RawNavngivenvejpostnummer } from "./raw.ts";
import type {
  AccessAddress,
  Address,
  Place,
  Position,
  Street,
  StreetGeometry,
  Suggestion,
  Validity,
} from "./types.ts";

// KDS' responses are checked here, field by field, before they become our types: a response that
// has changed shape is an error, never a value typed wrong. Only what we read is checked; `raw`
// stays KDS' object as it came (ADR-0005, ADR-0006).

/** A response without the shape the client reads. The client turns it into an `AdressevaelgerError`. */
export class ShapeError extends Error {
  override readonly name = "ShapeError";
}

type Json = Record<string, unknown>;

export function object(value: unknown, path: string): Json {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ShapeError(`${path} isn't an object`);
  }
  return value as Json;
}

/** An object, or `null` when it's `null` or missing. */
function optionalObject(value: unknown, path: string): Json | null {
  return value === null || value === undefined ? null : object(value, path);
}

function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) throw new ShapeError(`${path} isn't an array`);
  return value;
}

/** A list in a response. KDS leaves an empty one out: a search with no hits has no `fund`. */
export function list(value: unknown, path: string): unknown[] {
  return value === undefined ? [] : array(value, path);
}

function string(value: unknown, path: string): string {
  if (typeof value !== "string") throw new ShapeError(`${path} isn't a string`);
  return value;
}

/** A string, or `null` when it's `null` or missing. */
function optionalString(value: unknown, path: string): string | null {
  return value === null || value === undefined ? null : string(value, path);
}

function number(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new ShapeError(`${path} isn't a number`);
  }
  return value;
}

const crs = "EPSG:25832";

/**
 * Normalize one search hit. Returns `null` for hit types this library doesn't know, and throws a
 * `ShapeError` when a known type lacks a field it reads.
 */
export function normalizeSuggestion(hit: unknown, path = "hit"): Suggestion | null {
  const raw = object(hit, path);
  const at = (key: string) => `${path}.${key}`;
  switch (raw.type) {
    case "vejnavn": {
      // `vejnavn` and `vejnavnhusnummer` spell their fields in camelCase.
      const label = string(raw.titel, at("titel"));
      const streetName = optionalString(raw.vejNavn ?? raw.vejnavn, at("vejNavn"));
      return { type: "streetName", label, streetName: streetName || label };
    }
    case "vejnavnhusnummer":
      return {
        type: "streetNameNumber",
        label: string(raw.titel, at("titel")),
        streetName: string(raw.vejNavn ?? raw.vejnavn, at("vejNavn")),
        houseNumber: string(raw.husNummer ?? raw.husnummer, at("husNummer")),
      };
    case "navngivenvejpostnummer":
      return {
        type: "street",
        id: string(raw.id, at("id")),
        label: string(raw.titel, at("titel")),
        streetName: string(raw.vejnavn, at("vejnavn")),
        postal: {
          code: string(raw.postnr, at("postnr")),
          name: string(raw.postdistrikt, at("postdistrikt")),
        },
        accessAddressCount: number(raw.antal_husnumre, at("antal_husnumre")),
      };
    case "husnummer":
      return {
        type: "accessAddress",
        id: string(raw.id, at("id")),
        label: string(raw.titel, at("titel")),
        streetName: string(raw.vejnavn, at("vejnavn")),
        houseNumber: string(raw.husnummer, at("husnummer")),
      };
    case "adresse":
      return {
        type: "address",
        id: string(raw.id, at("id")),
        label: string(raw.titel, at("titel")),
        accessAddressId: string(raw.husnummerId, at("husnummerId")),
      };
    default:
      return null;
  }
}

/** The suggestions in a search response, leaving out hit types this library doesn't know. */
export function normalizeSearchResponse(body: unknown): Suggestion[] {
  const hits = list(object(body, "response").fund, "fund");
  return hits.flatMap((hit, index) => normalizeSuggestion(hit, `fund[${index}]`) ?? []);
}

function validity(raw: Json, path: string): Validity {
  return {
    validFrom: optionalString(raw.virkningfra, `${path}.virkningfra`),
    validTo: optionalString(raw.virkningtil, `${path}.virkningtil`),
    registeredFrom: optionalString(raw.registreringfra, `${path}.registreringfra`),
    registeredTo: optionalString(raw.registreringtil, `${path}.registreringtil`),
  };
}

function position(raw: Json, path: string): Position | null {
  const point = optionalObject(raw.adgangspunkt, `${path}.adgangspunkt`);
  const at = `${path}.adgangspunkt.koordinater`;
  const coordinates = point ? optionalObject(point.koordinater, at) : null;
  if (!coordinates) return null;
  return { x: number(coordinates.x, `${at}.x`), y: number(coordinates.y, `${at}.y`), crs };
}

/** The fields an address shares with its access address, read from KDS' `husnummer`. */
function place(raw: Json, path: string): Place {
  const at = (key: string) => `${path}.${key}`;
  const postnummer = object(raw.postnummer, at("postnummer"));
  const kommunedel = optionalObject(raw.navngivenvejkommunedel, at("navngivenvejkommunedel"));
  const vejpostnummer = optionalObject(raw.navngivenvejpostnummer, at("navngivenvejpostnummer"));
  const vej = optionalObject(raw.navngivenvej, at("navngivenvej"));
  const by = optionalObject(raw.supplerendebynavn, at("supplerendebynavn"));
  return {
    streetName: string(raw.vejnavn, at("vejnavn")),
    houseNumber: string(raw.husnummertekst, at("husnummertekst")),
    supplementaryTownName: by ? optionalString(by.navn, at("supplerendebynavn.navn")) : null,
    postal: {
      code: string(postnummer.postnr, at("postnummer.postnr")),
      name: string(postnummer.navn, at("postnummer.navn")),
    },
    municipalityCode: kommunedel
      ? optionalString(kommunedel.kommune, at("navngivenvejkommunedel.kommune"))
      : null,
    roadCode: kommunedel
      ? optionalString(kommunedel.vejkode, at("navngivenvejkommunedel.vejkode"))
      : null,
    streetId: vejpostnummer
      ? optionalString(vejpostnummer.id_lokalid, at("navngivenvejpostnummer.id_lokalid"))
      : null,
    namedRoadId: vej ? optionalString(vej.id_lokalid, at("navngivenvej.id_lokalid")) : null,
    position: position(raw, path),
  };
}

/** Normalize KDS' `husnummer`. Throws a `ShapeError` when it lacks a field this reads. */
export function normalizeAccessAddress(raw: unknown, path = "husnummer"): AccessAddress {
  const husnummer = object(raw, path);
  return {
    type: "accessAddress",
    id: string(husnummer.id_lokalid, `${path}.id_lokalid`),
    label: string(husnummer.adgangsadressebetegnelse, `${path}.adgangsadressebetegnelse`),
    ...place(husnummer, path),
    statusCode: string(husnummer.status, `${path}.status`),
    ...validity(husnummer, path),
    raw: husnummer as unknown as RawHusnummer,
  };
}

/** Normalize KDS' `adresse`. Throws a `ShapeError` when it lacks a field this reads. */
export function normalizeAddress(raw: unknown, path = "adresse"): Address {
  const adresse = object(raw, path);
  const at = (key: string) => `${path}.${key}`;
  const husnummer = object(adresse.husnummer, at("husnummer"));
  const { streetName, houseNumber, ...rest } = place(husnummer, at("husnummer"));
  return {
    type: "address",
    id: string(adresse.id_lokalid, at("id_lokalid")),
    label: string(adresse.adressebetegnelse, at("adressebetegnelse")),
    streetName,
    houseNumber,
    floor: optionalString(adresse.etagebetegnelse, at("etagebetegnelse")),
    door: optionalString(adresse.doerbetegnelse, at("doerbetegnelse")),
    ...rest,
    accessAddressId: string(husnummer.id_lokalid, at("husnummer.id_lokalid")),
    statusCode: string(adresse.status, at("status")),
    ...validity(adresse, path),
    raw: adresse as unknown as RawAdresse,
  };
}

function geometry(raw: Json, path: string): StreetGeometry | null {
  const geometri = optionalObject(raw.geometri, `${path}.geometri`);
  if (!geometri) return null;
  const at = `${path}.geometri.coordinates`;
  const coordinates = array(geometri.coordinates, at).map((line, i) =>
    array(line, `${at}[${i}]`).map((point, j): [number, number] => {
      const [x, y] = array(point, `${at}[${i}][${j}]`);
      return [number(x, `${at}[${i}][${j}][0]`), number(y, `${at}[${i}][${j}][1]`)];
    }),
  );
  return { type: "MultiLineString", coordinates, crs };
}

/** Normalize KDS' `navngivenvejpostnummer`. Throws a `ShapeError` when it lacks a field this reads. */
export function normalizeStreet(raw: unknown, path = "navngivenvejpostnummer"): Street {
  const street = object(raw, path);
  const at = (key: string) => `${path}.${key}`;
  return {
    type: "street",
    id: string(street.id, at("id")),
    label: string(street.titel, at("titel")),
    streetName: string(street.vejnavn, at("vejnavn")),
    postal: {
      code: string(street.postnr, at("postnr")),
      name: string(street.postdistrikt, at("postdistrikt")),
    },
    accessAddressCount: number(street.antal_husnumre, at("antal_husnumre")),
    geometry: geometry(street, path),
    raw: street as unknown as RawNavngivenvejpostnummer,
  };
}

/**
 * A stable key for a suggestion, e.g. as a React `key`. Use it instead of `id`: `streetName` and
 * `streetNameNumber` suggestions have none.
 */
export function suggestionKey(suggestion: Suggestion): string {
  return "id" in suggestion
    ? `${suggestion.type}:${suggestion.id}`
    : `${suggestion.type}:${suggestion.label}`;
}
