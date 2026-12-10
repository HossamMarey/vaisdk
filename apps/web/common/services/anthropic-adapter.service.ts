import "server-only";

import { createAnthropic } from "@ai-sdk/anthropic";
import { z } from "zod";

import type { ProviderErrorCode } from "@sahm/shared";

import { getStatusErrorCode } from "../utils/get-status-error-code.util";
import type { ProviderAdapter } from "./provider-adapter.interface";

/** Set on the SDK too, which would otherwise read `ANTHROPIC_BASE_URL`. */
const BASE_URL = "https://api.anthropic.com/v1";

const errorSchema = z.object({
  type: z.string().optional(),
  message: z.string().optional(),
  details: z.object({ error_code: z.string().optional() }).nullish(),
});

/** The error is wrapped in a response, and bare in an event of a stream. */
const bodySchema = z.union([
  z.object({ error: errorSchema }).transform(({ error }) => error),
  errorSchema,
]);

const ERROR_CODES_BY_TYPE = new Map<string, ProviderErrorCode>([
  ["authentication_error", "invalid_key"],
  ["permission_error", "invalid_key"],
  ["billing_error", "insufficient_quota"],
  ["rate_limit_error", "rate_limited"],
  ["not_found_error", "model_not_found"],
  ["request_too_large", "context_too_long"],
  ["api_error", "provider_unavailable"],
  ["timeout_error", "provider_unavailable"],
  ["overloaded_error", "provider_unavailable"],
]);

/** Too little credit, or a spend limit the person set: both come as a 400. */
const NO_CREDIT =
  /credit balance is too low|reached your specified .*usage limits/i;

export const anthropicAdapter: ProviderAdapter = {
  createModel: ({ apiKey, modelId, fetch }) =>
    createAnthropic({ apiKey, fetch, baseURL: BASE_URL })(modelId),
  listModels: ({ apiKey, fetch, signal }) =>
    fetch(`${BASE_URL}/models?limit=1`, {
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      signal,
    }),
  getErrorCode: (status, body) => {
    const {
      type,
      message = "",
      details,
    } = bodySchema.safeParse(body).data ?? {};

    // The tier's monthly spend cap is a 429, like a rate limit.
    if (
      details?.error_code === "enforced_spend_limit_reached" ||
      NO_CREDIT.test(message)
    ) {
      return "insufficient_quota";
    }
    if (/prompt is too long/i.test(message)) {
      return "context_too_long";
    }
    return ERROR_CODES_BY_TYPE.get(type ?? "") ?? getStatusErrorCode(status);
  },
};
