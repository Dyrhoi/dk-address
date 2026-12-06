/**
 * Response shapes as KDS Adressevælger returns them (Danish field names).
 * These are what `raw` holds on the normalized types.
 */

export type RawHitType =
  | "vejnavn"
  | "vejnavnhusnummer"
  | "navngivenvejpostnummer"
  | "husnummer"
  | "adresse";

/** One search hit. Field casing differs by type: `vejnavn` and `vejnavnhusnummer` use camelCase and have no id. */
export interface RawSearchHit {
  type: RawHitType | (string & {});
  titel: string;
  id?: string;
  vejnavn?: string;
  vejNavn?: string;
  husnummer?: string;
  husNummer?: string;
  postnr?: string;
  postdistrikt?: string;
  antal_husnumre?: number;
  husnummerId?: string;
}

export interface RawSearchResponse {
  status: "ok" | "fejl" | (string & {});
  beskrivelse: string;
  /** Left out when nothing matches. */
  fund?: RawSearchHit[];
}

export interface RawValidity {
  virkningfra: string | null;
  virkningtil: string | null;
  registreringfra: string | null;
  registreringtil: string | null;
}

export interface RawPointGeometry {
  type: "Point";
  crs: { type: "name"; properties: { name: string } };
  coordinates: [number, number];
}

export interface RawMultiLineStringGeometry {
  type: "MultiLineString";
  crs: { type: "name"; properties: { name: string } };
  coordinates: [number, number][][];
}

export interface RawHusnummer extends RawValidity {
  id_lokalid: string;
  husnummertekst: string;
  adgangsadressebetegnelse: string;
  vejnavn: string;
  status: string;
  adgangspunkt:
    | (RawValidity & {
        id_lokalid: string;
        status: string;
        geometri: RawPointGeometry | null;
        koordinater: { x: number; y: number } | null;
      })
    | null;
  postnummer: RawValidity & { id_lokalid: string; navn: string; postnr: string; status: string };
  navngivenvej: (RawValidity & { id_lokalid: string; vejnavn: string }) | null;
  navngivenvejkommunedel:
    | (RawValidity & { id_lokalid: string; kommune: string; vejkode: string; navngivenvej: string })
    | null;
  navngivenvejpostnummer: (RawValidity & { id_lokalid: string }) | null;
  supplerendebynavn: RawValidity & {
    id_lokalid: string | null;
    status: string | null;
    supplerendebynavn: string | null;
    navn: string | null;
  };
}

export interface RawAdresse extends RawValidity {
  id_lokalid: string;
  adressebetegnelse: string;
  etagebetegnelse: string | null;
  doerbetegnelse: string | null;
  status: string;
  husnummer: RawHusnummer;
}

export interface RawNavngivenvejpostnummer {
  id: string;
  type: "navngivenvejpostnummer";
  titel: string;
  vejnavn: string;
  postnummer: string;
  postnr: string;
  postdistrikt: string;
  antal_husnumre: number;
  geometri: RawMultiLineStringGeometry | null;
}
