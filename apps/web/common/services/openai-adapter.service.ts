import "server-only";

import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";

import type { ProviderErrorCode } from "@sahm/shared";

import { getStatusErrorCode } from "../utils/get-status-error-code.util";
import type { ProviderAdapter } from "./provider-adapter.interface";

/** Set on the SDK too, which would otherwise read `OPENAI_BASE_URL`. */
const BASE_URL = "https://api.openai.com/v1";

const errorSchema = z.object({
  code: z.string().nullish(),
  type: z.string().nullish(),
});

/**
 * The error sits in a response's `error`, in the `error` of a response that
 * failed mid-stream, or is the stream's error event itself.
 */
const bodySchema = z.union([
  z.object({ error: errorSchema }).transform(({ error }) => error),
  z
    .object({ response: z.object({ error: errorSchema }) })
    .transform(({ response }) => response.error),
  errorSchema,
]);

/**
 * What OpenAI's error codes, or failing that types, mean. It uses a 429 for
 * missing credit as well as for rate limits, so the status can't say which.
 */
const ERROR_CODES_BY_NAME = new Map<string, ProviderErrorCode>([
  ["invalid_api_key", "invalid_key"],
  ["insufficient_quota", "insufficient_quota"],
  ["billing_hard_limit_reached", "insufficient_quota"],
  ["credit_balance_exhausted", "insufficient_quota"],
  ["organization_spend_limit_exceeded", "insufficient_quota"],
  ["organization_usage_limit_exceeded", "insufficient_quota"],
  ["project_spend_limit_exceeded", "insufficient_quota"],
  ["api_key_spend_limit_exceeded", "insufficient_quota"],
  ["rate_limit_exceeded", "rate_limited"],
  ["rate_limit_error", "rate_limited"],
  ["slow_down", "rate_limited"],
  ["model_not_found", "model_not_found"],
  ["context_length_exceeded", "context_too_long"],
  ["server_error", "provider_unavailable"],
  ["server_is_overloaded", "provider_unavailable"],
  ["invalid_prompt", "content_filtered"],
  ["bio_policy", "content_filtered"],
  ["misalignment_policy_violation", "content_filtered"],
]);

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
  getErrorCode: (status, body) => {
    const { code, type } = bodySchema.safeParse(body).data ?? {};

    return (
      ERROR_CODES_BY_NAME.get(code ?? "") ??
      ERROR_CODES_BY_NAME.get(type ?? "") ??
      getStatusErrorCode(status)
    );
  },
};
