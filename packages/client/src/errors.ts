/**
 * Why a call to KDS failed. A list that comes back empty isn't a failure: only a lookup of one
 * item fails with `not-found`.
 */
export type AddressClientErrorReason =
  /** No answer: offline, blocked, or a custom `fetch` or client that threw. */
  | "network"
  /** KDS has nothing with the id, or the id isn't a UUID, which the client doesn't send. */
  | "not-found"
  /** KDS answered with an error, e.g. a bad token or a `limit` over 200. */
  | "rejected"
  /** KDS answered with something the client can't read, e.g. after a change in its API. */
  | "invalid-response";

interface ErrorOptions {
  reason: AddressClientErrorReason;
  status: number | null;
  url: string | null;
  cause?: unknown;
}

/**
 * A request to KDS Adressevælger that failed. `reason` says how. KDS answers errors with plain
 * Danish text (e.g. `maksimum skal være <= 200 (500)`), which is kept as `message`.
 */
export class AddressClientError extends Error {
  /** Always `"AddressClientError"`. */
  override readonly name = "AddressClientError";
  /** What went wrong: `network`, `not-found`, `rejected` or `invalid-response`. */
  readonly reason: AddressClientErrorReason;
  /**
   * HTTP status, or `null` without an answer: for `network`, and for an id that isn't a UUID.
   * `200` when KDS answered `{ status: "fejl" }`.
   */
  readonly status: number | null;
  /**
   * Request URL with the token redacted, or `null` when nothing was sent, or for an error thrown
   * by a client of your own.
   */
  readonly url: string | null;

  constructor(message: string, options: ErrorOptions) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.reason = options.reason;
    this.status = options.status;
    this.url = options.url === null ? null : redactToken(options.url);
  }
}

export function redactToken(url: string): string {
  return url.replace(/([?&]token=)[^&]*/i, "$1***");
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

/**
 * `error` as a failed request: itself when it is one, otherwise a `network` error caused by it,
 * for a custom client or `fetch` that throws something else.
 */
export function toRequestError(error: unknown): AddressClientError {
  if (error instanceof AddressClientError) return error;
  const message = error instanceof Error ? error.message : String(error);
  return new AddressClientError(message, {
    reason: "network",
    status: null,
    url: null,
    cause: error,
  });
}
