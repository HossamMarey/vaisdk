import { createOpenAI } from "@ai-sdk/openai";

import type { ProviderAdapter } from "./provider-adapter.interface";

/** Set on the SDK too, which would otherwise read `OPENAI_BASE_URL`. */
const BASE_URL = "https://api.openai.com/v1";

export const openaiAdapter: ProviderAdapter = {
  createModel: ({ apiKey, modelId, fetch }) =>
    createOpenAI({ apiKey, fetch, baseURL: BASE_URL })(modelId),
  providerOptions: {
    openai: {
      // OpenAI keeps every response unless told not to.
      store: false,
      // The SDK asks for summaries of the Reasoning by itself, and only a
      // verified organization may have them: an ordinary key would be refused.
      reasoningSummary: null,
    },
  },
  listModels: ({ apiKey, fetch, signal }) =>
    fetch(`${BASE_URL}/models`, {
      headers: { authorization: `Bearer ${apiKey}` },
      signal,
    }),
  getErrorCode: (status) => {
    if (status === 401 || status === 403) {
      return "invalid_key";
    }
    return status >= 500 ? "provider_unavailable" : "unknown";
  },
};
