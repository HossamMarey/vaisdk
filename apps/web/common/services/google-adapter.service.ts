import { createGoogle } from "@ai-sdk/google";
import { z } from "zod";

import type { ProviderAdapter } from "./provider-adapter.interface";

const MODEL_LIST_URL =
  "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1";

const errorSchema = z.object({
  error: z.object({
    details: z.array(z.looseObject({ reason: z.string().optional() })),
  }),
});

/** Google answers a bad key with a 400, so the reason has to be read. */
const isBadKeyBody = (body: unknown) =>
  errorSchema
    .safeParse(body)
    .data?.error.details.some(({ reason }) => reason === "API_KEY_INVALID") ??
  false;

export const googleAdapter: ProviderAdapter = {
  createModel: ({ apiKey, modelId, fetch }) =>
    createGoogle({ apiKey, fetch })(modelId),
  // Google sends summaries of the Reasoning only when asked, to any key.
  reasoningProviderOptions: {
    google: { thinkingConfig: { includeThoughts: true } },
  },
  // The key goes in a header, never in the URL as many of Google's examples do.
  listModels: ({ apiKey, fetch, signal }) =>
    fetch(MODEL_LIST_URL, { headers: { "x-goog-api-key": apiKey }, signal }),
  getErrorCode: (status, body) => {
    if (status === 401 || status === 403 || isBadKeyBody(body)) {
      return "invalid_key";
    }
    return status >= 500 ? "provider_unavailable" : "unknown";
  },
};
