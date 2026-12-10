import {
  API_KEY_HEADER,
  isProviderId,
  keyCheckRequestSchema,
} from "@sahm/shared";
import type { ErrorResponse, KeyCheckResponse, ProviderId } from "@sahm/shared";

import type { ProviderAdapter } from "@/common/services/provider-adapter.interface";
import {
  reportFailure,
  reportRefusal,
} from "@/common/services/provider-failure.service";

import { KEY_CHECK_TIME_LIMIT_MS } from "../constants/key-check.const";

export interface KeyCheckHandlerOptions {
  /**
   * Passed in by the route, not imported: this Module's Public API also reaches
   * the browser, which must not get the Providers' server code.
   */
  adapters: Record<ProviderId, ProviderAdapter>;
  /** Reaches the Provider. Tests pass a stand-in for its server. */
  providerFetch?: typeof fetch;
}

const turnDown = (
  error: "invalid_request" | "unknown_provider",
  status: number,
) => Response.json({ error }, { status });

const fail = (failure: ErrorResponse) =>
  Response.json(failure, {
    status: failure.error === "invalid_key" ? 401 : 502,
  });

/**
 * Builds the handler of the key check route: it asks the Provider for its list
 * of Models with the person's key, and says whether that worked.
 */
export const createKeyCheckHandler =
  ({ adapters, providerFetch = fetch }: KeyCheckHandlerOptions) =>
  async (request: Request): Promise<Response> => {
    const body = keyCheckRequestSchema.safeParse(
      await request.json().catch(() => undefined),
    );

    if (!body.success) {
      return turnDown("invalid_request", 400);
    }
    const { provider } = body.data;

    if (!isProviderId(provider)) {
      return turnDown("unknown_provider", 400);
    }
    const apiKey = request.headers.get(API_KEY_HEADER)?.trim();

    if (!apiKey) {
      return fail({ error: "invalid_key" });
    }

    const adapter = adapters[provider];
    const timeLimit = new AbortController();
    const timer = setTimeout(() => timeLimit.abort(), KEY_CHECK_TIME_LIMIT_MS);

    try {
      const response = await adapter.listModels({
        apiKey,
        fetch: providerFetch,
        // Ends the call too when the visitor cancels.
        signal: AbortSignal.any([request.signal, timeLimit.signal]),
      });

      if (response.ok) {
        await response.body?.cancel();
        return Response.json({ isValid: true } satisfies KeyCheckResponse);
      }
      return fail(
        reportRefusal(adapter, {
          status: response.status,
          body: await response.json().catch(() => undefined),
          headers: response.headers,
        }),
      );
    } catch {
      return fail(reportFailure("provider_unavailable"));
    } finally {
      clearTimeout(timer);
    }
  };
