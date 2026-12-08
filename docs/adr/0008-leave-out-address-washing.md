# ADR-0008: Leave KDS' address washing out of the packages

- **Status:** Accepted
- **Area:** Packages
- **Date:** 2026-12-06

## Context

KDS replaces DAWA's datavask with Adressevask (`/vask/`), on the same host and token as the Adressevælger. It takes an address as one string and answers with one address and a code, or with none. We asked whether the packages should use it: in the field, to give text that wasn't picked from the list an id, or in `@dk-address/client`, for servers and imports. In the field, someone who picks from the list already has an id, and search finds a fully typed address. Probing `/vask/` on 2026-12-06 also showed it is less reliable than search:

| Input                                       | `/vask/`                                                   | Search                            |
| ------------------------------------------- | ---------------------------------------------------------- | --------------------------------- |
| `Vesterbrogade 28 1th 1620`                 | `1000` "exact match": `Vesterbrogade 28, 1620 København V` | 14 candidates                     |
| `Vesterbrogade 28, 1. sal th, 1620`         | `1000` "exact match": `Vesterbrogade 28, 1620 København V` | 2 candidates, `1. tv` and `1. th` |
| `Vesterbrogade 28, 1. th, DK-1620`          | `-300`, no postcode                                        | The address                       |
| `Vesterbrogade 28, 1620 København V, 1. th` | `-300`, no postcode                                        | 14 candidates                     |
| `Vesterbrogade nr. 28, 1. th, 1620`         | `-1000`, not an address                                    | Nothing                           |

When it can't read a floor and door, it drops them and reports an exact match on the house number's own address, if it has one. It never returns candidates: KDS' docs say DAWA's codes for several possible matches weren't carried over, and an ambiguous input gets no result.

## Decision

Don't wrap Adressevask. The field doesn't wash text, `@dk-address/client` has no washing method, and the packages turn text into an address only through search.

## Consequences

- The packages call only search and lookup by id, which we probe, test against fixtures and document.
- Text typed into the fields after `expand()` submits without an id, as before. An app that needs an id requires a pick ("Vælg en adresse fra listen." in the forms guide).
- Code that cleans stored addresses, for example after DAWA's datavask, calls `/vask/` itself. It should treat a `1000` as a match only if the result keeps the floor and door the input had.
- We give up a one-call way to turn text into an id on a server.
- Worth another look if KDS starts returning candidates or stops dropping a floor and door it can't read, or if people using the packages ask for text-to-id. `bun scripts/probe.ts path "vask/?adresse=<text>" --raw` rechecks the table.

## Alternatives considered

- **Wash in the field**, on blur or once the fields are filled by hand. Search already finds a typed address. A false `1000` would pick the wrong unit, and nobody would see a list to catch it.
- **A thin `wash()` in the client.** Little code, but it would pass KDS' false exact matches on as our result, and a type that promises an exact match would promise more than the code checks (ADR-0006).
- **Our own washing on top of `/vask/`**: drop `DK-` and `nr.`, move a floor and door before the postcode, and check the result's floor and door against the input. That's parsing to maintain, and to keep in step with whatever KDS fixes, for a use nobody has asked for.
- **Turn text into an address with search**: one hit is the address, several are candidates, like DAWA's categories. Search's candidates make this the best option if people ask, but it would be a new API to design and maintain, with no known demand.
- **Port DAWA's datavask.** DAWA's code is MIT licensed. Its scoring runs in memory and would port: it aligns the input with each candidate's text, measures the difference field by field, and puts the result in category A (exact), B (house number, postcode, floor and door exact, street name close) or C, dropping to C when A or B has more than one hit. Its candidates came from DAWA's own database, though, with every historical version of every address, and from large-recipient postcodes and a nearest-street-name query. We'd get them from KDS search instead, so this is the option above with DAWA's scoring on top, and it has the same lack of demand. Hosting the data ourselves would make us a data provider, not a client.

## References

- KDS' [Adressevask documentation](https://confluence.kds.dk/spaces/ADV/pages/273743988/Adressevask) (in Danish)
- DAWA's datavask: [`sqlModel.js`](https://github.com/DanmarksAdresser/Dawa/blob/master/packages/server/apiSpecification/datavask/sqlModel.js) and [`adresseTextMatch.js`](https://github.com/DanmarksAdresser/Dawa/blob/master/packages/server/apiSpecification/adresseTextMatch.js)
- `docs/kds-api.md`, for search's own quirks
- `apps/docs/content/blog/skift-fra-dawa.mdx`, which points DAWA's washing users to KDS
- The line on Adressevask in `AGENTS.md`
