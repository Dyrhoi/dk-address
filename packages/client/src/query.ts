/** KDS rejects `tekst` longer than this with a 400. */
export const MAX_QUERY_LENGTH = 73;

// Anything other than letters, digits, whitespace and . , ' - changes results:
// "&" returns nothing, "%" returns fewer hits, and HTML returns nothing.
const DISALLOWED = /[^\p{L}\p{N}\s.,'-]/gu;

/**
 * Clean free text before sending it as `tekst`: replace characters KDS chokes on with
 * spaces, collapse whitespace and cap the length. Returns `""` when nothing is left.
 */
export function sanitizeQuery(text: string): string {
  return text
    .replace(DISALLOWED, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUERY_LENGTH)
    .trimEnd();
}
