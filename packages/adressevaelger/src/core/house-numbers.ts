import type { AccessAddress, AccessAddressSuggestion, Suggestion } from "../client/types.ts";

const collator = new Intl.Collator("da", { numeric: true, sensitivity: "base" });

/**
 * KDS only matches whole house numbers, so `Vesterbrogade 2, 1620` finds nothing while
 * someone types "28". This matches the street's house numbers by prefix instead.
 */
export function matchHouseNumbers(
  accessAddresses: readonly AccessAddress[],
  typed: string,
): AccessAddressSuggestion[] {
  const prefix = typed.trim().toLowerCase();
  if (!prefix) return [];
  return accessAddresses
    .filter((accessAddress) => accessAddress.houseNumber.toLowerCase().startsWith(prefix))
    .toSorted((a, b) => collator.compare(a.houseNumber, b.houseNumber))
    .map((accessAddress) => ({
      type: "accessAddress",
      id: accessAddress.id,
      label: accessAddress.label,
      streetName: accessAddress.streetName,
      houseNumber: accessAddress.houseNumber,
    }));
}

/**
 * Server results first, then prefix matches the server did not already return, either as
 * the access address itself or as one of its addresses.
 */
export function mergeSuggestions(
  server: readonly Suggestion[],
  local: readonly Suggestion[],
  limit: number,
): Suggestion[] {
  const seen = new Set<string>();
  for (const suggestion of server) {
    if ("id" in suggestion) seen.add(suggestion.id);
    if (suggestion.type === "address") seen.add(suggestion.accessAddressId);
  }
  const extra = local.filter((suggestion) => !("id" in suggestion) || !seen.has(suggestion.id));
  return [...server, ...extra].slice(0, limit);
}
