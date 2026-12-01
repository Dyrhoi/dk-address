import type {
  RawAdresse,
  RawHusnummer,
  RawNavngivenvejpostnummer,
  RawSearchHit,
  RawValidity,
} from "./raw.ts";
import type { AccessAddress, Address, Street, Suggestion, Validity } from "./types.ts";

/** Normalize one search hit. Returns `null` for hit types this library does not know. */
export function normalizeSuggestion(hit: RawSearchHit): Suggestion | null {
  const streetName = hit.vejnavn ?? hit.vejNavn ?? "";
  const houseNumber = hit.husnummer ?? hit.husNummer ?? "";
  switch (hit.type) {
    case "vejnavn":
      return { type: "streetName", label: hit.titel, streetName: streetName || hit.titel };
    case "vejnavnhusnummer":
      return { type: "streetNameNumber", label: hit.titel, streetName, houseNumber };
    case "navngivenvejpostnummer":
      if (!hit.id) return null;
      return {
        type: "street",
        id: hit.id,
        label: hit.titel,
        streetName,
        postalCode: hit.postnr ?? "",
        postalDistrict: hit.postdistrikt ?? "",
        accessAddressCount: hit.antal_husnumre ?? 0,
      };
    case "husnummer":
      if (!hit.id) return null;
      return { type: "accessAddress", id: hit.id, label: hit.titel, streetName, houseNumber };
    case "adresse":
      if (!hit.id) return null;
      return {
        type: "address",
        id: hit.id,
        label: hit.titel,
        accessAddressId: hit.husnummerId ?? "",
      };
    default:
      return null;
  }
}

function validity(raw: RawValidity): Validity {
  return {
    validFrom: raw.virkningfra,
    validTo: raw.virkningtil,
    registeredFrom: raw.registreringfra,
    registeredTo: raw.registreringtil,
  };
}

export function normalizeAccessAddress(raw: RawHusnummer): AccessAddress {
  const point = raw.adgangspunkt?.koordinater ?? null;
  return {
    type: "accessAddress",
    id: raw.id_lokalid,
    label: raw.adgangsadressebetegnelse,
    houseNumber: raw.husnummertekst,
    streetName: raw.vejnavn,
    statusCode: raw.status,
    position: point ? { x: point.x, y: point.y, crs: "EPSG:25832" } : null,
    postalCode: {
      id: raw.postnummer.id_lokalid,
      code: raw.postnummer.postnr,
      name: raw.postnummer.navn,
    },
    municipalityCode: raw.navngivenvejkommunedel?.kommune ?? null,
    roadCode: raw.navngivenvejkommunedel?.vejkode ?? null,
    streetId: raw.navngivenvejpostnummer?.id_lokalid ?? null,
    namedRoadId: raw.navngivenvej?.id_lokalid ?? null,
    supplementaryTownName: raw.supplerendebynavn?.navn ?? null,
    ...validity(raw),
    raw,
  };
}

export function normalizeAddress(raw: RawAdresse): Address {
  return {
    type: "address",
    id: raw.id_lokalid,
    label: raw.adressebetegnelse,
    floor: raw.etagebetegnelse,
    door: raw.doerbetegnelse,
    statusCode: raw.status,
    accessAddress: normalizeAccessAddress(raw.husnummer),
    ...validity(raw),
    raw,
  };
}

export function normalizeStreet(raw: RawNavngivenvejpostnummer): Street {
  return {
    type: "street",
    id: raw.id,
    label: raw.titel,
    streetName: raw.vejnavn,
    postalCode: raw.postnr,
    postalDistrict: raw.postdistrikt,
    postalCodeId: raw.postnummer,
    accessAddressCount: raw.antal_husnumre,
    geometry: raw.geometri
      ? { type: "MultiLineString", coordinates: raw.geometri.coordinates, crs: "EPSG:25832" }
      : null,
    raw,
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
