import type { LanguageModel, streamText } from "ai";

import type { ErrorCode } from "@sahm/shared";

/** What the server needs to talk to one Provider. */
export interface ProviderAdapter {
  /** The AI SDK model that answers with the person's API key. */
  createModel: (options: {
    apiKey: string;
    modelId: string;
    fetch: typeof fetch;
  }) => LanguageModel;
  /** Settings only this Provider knows, sent with every request for an Answer. */
  providerOptions?: NonNullable<
    Parameters<typeof streamText>[0]["providerOptions"]
  >;
  /** Asks for the list of Models: a free request only a good key can make. */
  listModels: (options: {
    apiKey: string;
    fetch: typeof fetch;
    signal: AbortSignal;
  }) => Promise<Response>;
  /** Why the Provider turned a request down, from its status and error body. */
  getErrorCode: (status: number, body: unknown) => ErrorCode;
}
