/** Why a request to KDS failed. */
export type RequestErrorReason =
  /** No answer: offline, blocked, or a custom `fetch` or client that threw. */
  | "network"
  /** KDS answered with an error, e.g. a bad token or a `limit` over 200. */
  | "rejected"
  /** KDS answered with something the client can't read, e.g. after a change in its API. */
  | "invalid-response";

/** Why looking something up failed: a failed request, or KDS has nothing with that id. */
export type AdressevaelgerErrorReason = RequestErrorReason | "not-found";

interface ErrorOptions<Reason extends AdressevaelgerErrorReason> {
  reason: Reason;
  status: number | null;
  url: string | null;
  cause?: unknown;
}

/**
 * A failed request to KDS Adressevælger, or a lookup that found nothing. `reason` says which.
 * KDS answers errors with plain Danish text (e.g. `maksimum skal være <= 200 (500)`), which is
 * kept as `message`.
 */
export class AdressevaelgerError<
  Reason extends AdressevaelgerErrorReason = AdressevaelgerErrorReason,
> extends Error {
  /** Always `"AdressevaelgerError"`. */
  override readonly name = "AdressevaelgerError";
  /** What went wrong: `network`, `rejected`, `invalid-response` or `not-found`. */
  readonly reason: Reason;
  /** HTTP status, or `null` for `network`. `200` when KDS answered `{ status: "fejl" }`. */
  readonly status: number | null;
  /**
   * Request URL with the token redacted. `null` when there's no URL to report: for a `not-found`
   * the field reports, and for an error thrown by a client of your own.
   */
  readonly url: string | null;

  constructor(message: string, options: ErrorOptions<Reason>) {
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
export function toRequestError(error: unknown): AdressevaelgerError<RequestErrorReason> {
  if (error instanceof AdressevaelgerError && error.reason !== "not-found") {
    return error as AdressevaelgerError<RequestErrorReason>;
  }
  const message = error instanceof Error ? error.message : String(error);
  return new AdressevaelgerError(message, {
    reason: "network",
    status: null,
    url: null,
    cause: error,
  });
}
