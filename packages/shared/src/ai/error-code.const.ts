/**
 * The named reasons an Answer fails. The server sends only the code, never the
 * Provider's own message, which may hold the API key. `aborted` is the person
 * pressing Stop, which the app notes itself and doesn't treat as a failure.
 */
export const ERROR_CODES = [
  "invalid_key",
  "insufficient_quota",
  "rate_limited",
  "model_not_found",
  "context_too_long",
  "provider_unavailable",
  "content_filtered",
  "network",
  "aborted",
  "unknown",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/** Why a call to a Provider fails: any Error code but the person's own Stop. */
export type ProviderErrorCode = Exclude<ErrorCode, "aborted">;

/** How long to wait on `rate_limited` when the Provider doesn't say. */
export const DEFAULT_RETRY_AFTER_SECONDS = 10;
