import type { ProviderErrorCode } from "@sahm/shared";

const STATUS_CODES = new Map<number, ProviderErrorCode>([
  [401, "invalid_key"],
  [402, "insufficient_quota"],
  [403, "invalid_key"],
  [404, "model_not_found"],
  [413, "context_too_long"],
  [429, "rate_limited"],
]);

/**
 * The Error code an HTTP status means by itself, once a Provider's error body
 * has said nothing more exact.
 */
export const getStatusErrorCode = (
  status: number | undefined,
): ProviderErrorCode => {
  if (status === undefined) {
    return "unknown";
  }
  return (
    STATUS_CODES.get(status) ??
    (status >= 500 ? "provider_unavailable" : "unknown")
  );
};
