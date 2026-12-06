const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/;

/**
 * `id` trimmed and in lowercase, as KDS writes ids, or `null` when it isn't a UUID: KDS answers
 * those with a 400, while the client says it found nothing, without asking.
 */
export function parseUuid(id: string): string | null {
  const lower = id.trim().toLowerCase();
  return UUID.test(lower) ? lower : null;
}
