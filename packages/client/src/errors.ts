/**
 * A failed request to KDS Adressevælger. KDS answers errors with plain Danish text
 * (e.g. `maksimum skal være <= 200 (500)`), which is kept as `message`.
 */
export class AdressevaelgerError extends Error {
  /** Always `"AdressevaelgerError"`. */
  override readonly name = "AdressevaelgerError";
  /** KDS's Danish error text, e.g. `maksimum skal være <= 200 (500)`. */
  declare message: string;
  /** HTTP status. `200` when KDS answered `{ status: "fejl" }`. */
  readonly status: number;
  /** Request URL with the token redacted. */
  readonly url: string;

  constructor(message: string, options: { status: number; url: string }) {
    super(message);
    this.status = options.status;
    this.url = redactToken(options.url);
  }
}

export function redactToken(url: string): string {
  return url.replace(/([?&]token=)[^&]*/i, "$1***");
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}
