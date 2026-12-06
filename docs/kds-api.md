# KDS API notes

What the Adressevælger API actually does, found by probing it with [`scripts/probe.ts`](../scripts/probe.ts). These notes are for working on `@dk-address/client` and `@dk-address/core`. Behaviour that people notice while typing is also on the docs site's "How KDS searches" page ([`apps/docs/content/docs/kds-api.mdx`](../apps/docs/content/docs/kds-api.mdx)); update both when a quirk changes what users see.

KDS's own documentation (in Danish) describes the parameters: [search](https://confluence.kds.dk/spaces/ADV/pages/244318431/Adressev%C3%A6lger+-+Fonetisk+s%C3%B8gning) and [lookup by id](https://confluence.kds.dk/spaces/ADV/pages/246743156/Adressev%C3%A6lger+-+Opslag+med+ID). These notes cover what it leaves out. They were recorded in November 2026; check with the probe CLI before relying on one.

## Requests

- Base URL `https://adressevaelger.dk`. `token` is required; any string of 10 or more characters works, and KDS asks everyone to use `adressevaelger123` until user management arrives (expected around 2027).
- CORS is `*` everywhere, responses are `Cache-Control: public, max-age=86400`, and searches take about 60 to 110 ms.
- Query parameter names are case-insensitive (`kommunekode` and `kommuneKode` both work).
- `tekst` must be 1 to 73 characters. `maksimum` defaults to 100 and must be at most 200. There is no paging.

## Search behaviour

- **The level depends on uniqueness, not on the text.** `Vesterbrog` returns streets, but with `kommunekode=0101` there is only one Vesterbrogade, so it returns its house numbers and addresses straight away.
- **House numbers match exactly.** `Vesterbrogade 2 1620` returns nothing: the street has `2A` to `2Z` and `20` to `29H` but no plain `2`. Floors and doors match by prefix: `28, st,` gives the five ground-floor units and `28, 2. t,` gives `2. tv` and `2. th`.
- **A house number after the postcode is ignored.** `Vesterbrogade 1620 28` and `Vesterbrogade 1620 København V28` return the street's house numbers from `1A`, as if the 28 weren't there. The number has to come straight after the street name, which is where the caret gap puts it.
- **A district name in free text is ignored.** `Vesterbrogade 28 København V` returns 28s from all over the country. Only the 4-digit postcode narrows it: `Vesterbrogade 28, st. 2, 1620` finds the one address. With `fields`, the store adds the picked postcode like that when someone searches again after a pick.
- **Stray commas and spaces are fine.** `Vesterbrogade , 1620 København V` and `Vesterbrogade 28, , 1620 København V` work, which is what makes the caret gaps possible.
- **In address search, a house number with a single unit comes back as an `adresse`**, while one with several stays a `husnummer`.
- **Supplementary town names** appear in address titles (`Vesterbrogade 2, Humlum, 7600 Struer`) but not in street titles.
- **Phonetic matching is modest.** `Sanct Keld` finds Sankt Kjelds Plads; `vesterbrougade` finds nothing.
- **Some characters change results.** `&` and HTML return nothing and `%` returns fewer hits, so the client cleans text first.

## Response quirks

- An address's `adressebetegnelse` is `{street} {house number}, {floor}. {door}, {supplementary town name}, {postal code} {district}`, leaving out what it doesn't have: `Vesterbrogade 28, st., 1620 København V`, `Vesterbrogade 2, Humlum, 7600 Struer`. `addressFields` in core writes multi-part fields the same way, and its tests check that against the fixtures. None of them has a door without a floor yet.
- `vejnavn` and `vejnavnhusnummer` hits have no `id` and use `vejNavn` / `husNummer`, while the other types use `vejnavn` / `husnummer`.
- Errors are plain Danish text with `content-type: text/html`, e.g. `maksimum skal være <= 200 (500)` or `Ugyldigt token (short)`. An unknown id is a 404 with an empty body.
- An id that isn't a UUID is a 400 (`id skal være en gyldig uuid (not-a-uuid)`), not a 404, so the client rejects with `not-found` for one without asking, as for an unknown id. KDS finds an id in upper case too, but always answers in lower case, which is why the client lowercases ids before a lookup: a lookup of several ids matches the answers to them.
- `navngivenvejkommunedel.kommune` is one of 99 codes: the 98 municipalities, and `0411` for Christiansø, which belongs to none. `municipalities.ts` lists them, checked with a search in each.
- `id_lokalids` lookups (comma-separated) return results in a different order than requested. When KDS knows none of the ids, the lookup is a 404, like a single unknown id, not an empty list.
- A search with no hits answers `{ "status": "ok", "beskrivelse": "" }`, with no `fund` at all. The client reads a missing list as empty.
- `/husnumre/soeg` only returns `husnummer` hits (and streets on the way), never an `adresse`.
- Coordinates are only `EPSG:25832`.
- `antal_husnumre` on a street can differ slightly from the number of house numbers its list returns (343 against 341 for Vesterbrogade 1620).

## Undocumented endpoints

| Endpoint                               | Returns                                                                           |
| -------------------------------------- | --------------------------------------------------------------------------------- |
| `/navngivenvejpostnumre/{id}`          | The street in one postal area, with its geometry                                  |
| `/navngivenvejpostnumre/{id}/husnumre` | Every house number on it (about 650 KB raw, 22 KB gzipped for Vesterbrogade 1620) |
| `/husnumre?id_lokalids=a,b`            | Several house numbers at once                                                     |

KDS's own GUI component uses `/navngivenvejpostnumre/{id}`, so the first is at least relied upon. The store uses the second for house-number prefix matching and falls back to KDS's exact matches when it fails.

Streets have no batch lookup: `/navngivenvejpostnumre?id_lokalids=a,b` returns 404, so several streets take one request each.
