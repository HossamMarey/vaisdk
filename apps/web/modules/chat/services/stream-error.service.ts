import "server-only";

import { APICallError, StreamProviderError } from "ai";

import type { ErrorResponse } from "@sahm/shared";

import type { ProviderAdapter } from "@/common/services/provider-adapter.interface";
import {
  reportFailure,
  reportRefusal,
} from "@/common/services/provider-failure.service";

const parseJson = (text: string | undefined): unknown => {
  try {
    return JSON.parse(text ?? "");
  } catch {
    return undefined;
  }
};

/** Reports an error the AI SDK met while asking a Provider for an Answer. */
export const reportStreamError = (
  adapter: ProviderAdapter,
  error: unknown,
): ErrorResponse => {
  // An error event inside a stream that had started well.
  if (StreamProviderError.isInstance(error)) {
    return reportRefusal(adapter, {
      status: error.statusCode,
      body: error.data,
    });
  }
  if (APICallError.isInstance(error) && error.statusCode !== undefined) {
    return reportRefusal(adapter, {
      status: error.statusCode,
      // Anthropic's error event, sent first, arrives only as text.
      body: error.data ?? parseJson(error.responseBody),
      headers: new Headers(error.responseHeaders),
    });
  }
  // An API call with no status never reached the Provider.
  return reportFailure(
    APICallError.isInstance(error) ? "provider_unavailable" : "unknown",
  );
};
