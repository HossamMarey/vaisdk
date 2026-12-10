/**
 * The named reasons a call to a Provider fails. The server sends only the code,
 * never the Provider's own message, which may hold the API key.
 */
export const ERROR_CODES = [
  "invalid_key",
  "provider_unavailable",
  "network",
  "unknown",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
