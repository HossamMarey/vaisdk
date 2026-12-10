import { DEFAULT_RETRY_AFTER_SECONDS } from "@sahm/shared";
import type { ErrorResponse, ProviderErrorCode } from "@sahm/shared";

import type { ProviderAdapter } from "./provider-adapter.interface";

interface FailureDetails {
  status?: number | undefined;
  retryAfter?: number | undefined;
}

/**
 * What the browser is told about a failed call to a Provider, and the one line
 * the server logs about it. Neither holds anything the Provider wrote.
 */
export const reportFailure = (
  code: ProviderErrorCode,
  { status, retryAfter }: FailureDetails = {},
): ErrorResponse => {
  const errorId =
    code === "unknown" ? crypto.randomUUID().slice(0, 8) : undefined;

  console.error(
    "The call to the Provider failed:",
    code,
    ...[status, errorId].filter((detail) => detail !== undefined),
  );
  return {
    error: code,
    ...(code === "rate_limited"
      ? {
          retryAfter:
            retryAfter && retryAfter > 0
              ? Math.ceil(retryAfter)
              : DEFAULT_RETRY_AFTER_SECONDS,
        }
      : {}),
    ...(errorId ? { errorId } : {}),
  };
};

interface ProviderRefusal {
  status: number | undefined;
  /** The Provider's error, parsed. */
  body: unknown;
  headers?: Headers | undefined;
}

/** Reports a failure the Provider described, in a response or in a stream. */
export const reportRefusal = (
  adapter: ProviderAdapter,
  { status, body, headers }: ProviderRefusal,
): ErrorResponse => {
  // In seconds. A date, which none of the Providers sends, counts as nothing.
  const header = Number(headers?.get("retry-after"));

  return reportFailure(adapter.getErrorCode(status, body), {
    status,
    retryAfter: header > 0 ? header : adapter.getRetryAfter?.(body),
  });
};
