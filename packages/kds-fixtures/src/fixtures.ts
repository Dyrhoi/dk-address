// Recorded KDS responses, imported statically so they load in the unit tests and in the browser.
// Add a fixture: bun scripts/probe.ts … --save packages/kds-fixtures/src/fixtures/<name>.json, then list it here.
import accessAddressUnits from "./fixtures/access-address-units.json";
import accessAddress from "./fixtures/access-address.json";
import accessAddressesMulti from "./fixtures/access-addresses-multi.json";
import addressHumlum from "./fixtures/address-humlum.json";
import addressVesterbrogade28 from "./fixtures/address-vesterbrogade-28.json";
import addressVesterbrogade2aKl from "./fixtures/address-vesterbrogade-2a-kl.json";
import address from "./fixtures/address.json";
import addressesMulti from "./fixtures/addresses-multi.json";
import errorInvalidUuid from "./fixtures/error-invalid-uuid.json";
import errorLimit from "./fixtures/error-limit.json";
import errorNotFound from "./fixtures/error-not-found.json";
import errorToken from "./fixtures/error-token.json";
import searchAccessVesterbrogade28 from "./fixtures/search-access-vesterbrogade-28.json";
import searchAccessVesterbrogadeStreet from "./fixtures/search-access-vesterbrogade-street.json";
import searchChristian8 from "./fixtures/search-christian-8.json";
import searchHumlum from "./fixtures/search-humlum.json";
import searchLaerke from "./fixtures/search-laerke.json";
import searchVesterbrogKommune0101 from "./fixtures/search-vesterbrog-kommune-0101.json";
import searchVesterbrog from "./fixtures/search-vesterbrog.json";
import searchVesterbrogade21620 from "./fixtures/search-vesterbrogade-2-1620.json";
import searchVesterbrogade2St1 from "./fixtures/search-vesterbrogade-2-st-1.json";
import searchVesterbrogade2 from "./fixtures/search-vesterbrogade-2.json";
import searchVesterbrogade28St2With1620 from "./fixtures/search-vesterbrogade-28-st-2-1620.json";
import searchVesterbrogade28St from "./fixtures/search-vesterbrogade-28-st.json";
import searchVesterbrogade28Units from "./fixtures/search-vesterbrogade-28-units.json";
import searchVesterbrogade28 from "./fixtures/search-vesterbrogade-28.json";
import searchVesterbrogadeStreet from "./fixtures/search-vesterbrogade-street.json";
import streetHouseNumbers from "./fixtures/street-house-numbers.json";
import street from "./fixtures/street.json";

export const fixtures = {
  "access-address-units": accessAddressUnits,
  "access-address": accessAddress,
  "access-addresses-multi": accessAddressesMulti,
  "address-humlum": addressHumlum,
  "address-vesterbrogade-28": addressVesterbrogade28,
  "address-vesterbrogade-2a-kl": addressVesterbrogade2aKl,
  address: address,
  "addresses-multi": addressesMulti,
  "error-invalid-uuid": errorInvalidUuid,
  "error-limit": errorLimit,
  "error-not-found": errorNotFound,
  "error-token": errorToken,
  "search-access-vesterbrogade-28": searchAccessVesterbrogade28,
  "search-access-vesterbrogade-street": searchAccessVesterbrogadeStreet,
  "search-christian-8": searchChristian8,
  "search-humlum": searchHumlum,
  "search-laerke": searchLaerke,
  "search-vesterbrog-kommune-0101": searchVesterbrogKommune0101,
  "search-vesterbrog": searchVesterbrog,
  "search-vesterbrogade-2-1620": searchVesterbrogade21620,
  "search-vesterbrogade-2-st-1": searchVesterbrogade2St1,
  "search-vesterbrogade-2": searchVesterbrogade2,
  "search-vesterbrogade-28-st-2-1620": searchVesterbrogade28St2With1620,
  "search-vesterbrogade-28-st": searchVesterbrogade28St,
  "search-vesterbrogade-28-units": searchVesterbrogade28Units,
  "search-vesterbrogade-28": searchVesterbrogade28,
  "search-vesterbrogade-street": searchVesterbrogadeStreet,
  "street-house-numbers": streetHouseNumbers,
  street: street,
};

export type FixtureName = keyof typeof fixtures;
