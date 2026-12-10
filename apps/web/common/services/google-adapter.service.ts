import "server-only";

import { createGoogle } from "@ai-sdk/google";
import { z } from "zod";

import { getStatusErrorCode } from "../utils/get-status-error-code.util";
import type { ProviderAdapter } from "./provider-adapter.interface";

const MODEL_LIST_URL =
  "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1";

const errorSchema = z.object({
  status: z.string().optional(),
  message: z.string().optional(),
  details: z
    .array(
      z.looseObject({
        reason: z.string().optional(),
        retryDelay: z.string().optional(),
      }),
    )
    .optional(),
});

/** The error is wrapped in a response, and bare in an event of a stream. */
const bodySchema = z.union([
  z.object({ error: errorSchema }).transform(({ error }) => error),
  errorSchema,
]);

const readError = (body: unknown) => bodySchema.safeParse(body).data ?? {};

/** What Google says about input past the Model's limit, in its several ways. */
const TOO_LONG = /input token count|input context is too long/i;

/** As in "Please retry in 56.1s", for a limit with no `RetryInfo`. */
const RETRY_IN = /retry in ([0-9.]+)(ms|s)/i;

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
    const { status: name, message = "", details = [] } = readError(body);

    // Google answers a bad key with a 400, so the reason has to be read.
    if (details.some(({ reason }) => reason === "API_KEY_INVALID")) {
      return "invalid_key";
    }
    // The free tier isn't offered in the person's country: they need billing.
    if (status === 400 && name === "FAILED_PRECONDITION") {
      return "insufficient_quota";
    }
    if ((status === 400 || status === 500) && TOO_LONG.test(message)) {
      return "context_too_long";
    }
    return getStatusErrorCode(status);
  },
  getRetryAfter: (body) => {
    const { message = "", details = [] } = readError(body);
    const delay = details.find(({ retryDelay }) => retryDelay)?.retryDelay;

    if (delay) {
      return Number.parseFloat(delay);
    }
    const [, amount, unit] = RETRY_IN.exec(message) ?? [];

    return amount ? Number(amount) / (unit === "ms" ? 1000 : 1) : undefined;
  },
};
