import { createAnthropic } from "@ai-sdk/anthropic";

import type { ProviderAdapter } from "./provider-adapter.interface";

/** Set on the SDK too, which would otherwise read `ANTHROPIC_BASE_URL`. */
const BASE_URL = "https://api.anthropic.com/v1";

export const anthropicAdapter: ProviderAdapter = {
  createModel: ({ apiKey, modelId, fetch }) =>
    createAnthropic({ apiKey, fetch, baseURL: BASE_URL })(modelId),
  listModels: ({ apiKey, fetch, signal }) =>
    fetch(`${BASE_URL}/models?limit=1`, {
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      signal,
    }),
  getErrorCode: (status) => {
    if (status === 401 || status === 403) {
      return "invalid_key";
    }
    return status >= 500 ? "provider_unavailable" : "unknown";
  },
};
