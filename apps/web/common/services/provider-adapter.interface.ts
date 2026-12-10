import type { LanguageModel, streamText } from "ai";

import type { ProviderErrorCode } from "@sahm/shared";

type ProviderOptions = NonNullable<
  Parameters<typeof streamText>[0]["providerOptions"]
>;

/** What the server needs to talk to one Provider. */
export interface ProviderAdapter {
  /** The AI SDK model that answers with the person's API key. */
  createModel: (options: {
    apiKey: string;
    modelId: string;
    fetch: typeof fetch;
  }) => LanguageModel;
  /** Settings only this Provider knows, sent with every request for an Answer. */
  providerOptions?: ProviderOptions;
  /** More of them, sent only when the Model reasons. */
  reasoningProviderOptions?: ProviderOptions;
  /** Asks for the list of Models: a free request only a good key can make. */
  listModels: (options: {
    apiKey: string;
    fetch: typeof fetch;
    signal: AbortSignal;
  }) => Promise<Response>;
  /**
   * Why the Provider turned a request down or broke off an Answer, from its
   * status and error body. The status alone often can't say.
   */
  getErrorCode: (
    status: number | undefined,
    body: unknown,
  ) => ProviderErrorCode;
  /** Seconds to wait, for a Provider that says so in the body, not a header. */
  getRetryAfter?: (body: unknown) => number | undefined;
}
