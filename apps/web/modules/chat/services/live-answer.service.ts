import "server-only";

import {
  APICallError,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
} from "ai";

import type {
  ChatMessageMetadata,
  ChatRequestMessage,
  Effort,
  ErrorCode,
  ModelInfo,
  ProviderId,
} from "@sahm/shared";

import { providerAdapters } from "@/common/services/provider-adapters.service";

import {
  LIVE_SYSTEM_PROMPT,
  MAX_OUTPUT_TOKENS,
} from "../constants/live-answer.const";
import { dropCustomChunks } from "../utils/drop-custom-chunks.util";
import { onStreamCancel } from "../utils/on-stream-cancel.util";
import { toModelMessages } from "../utils/to-model-messages.util";

interface LiveAnswerOptions {
  providerId: ProviderId;
  model: ModelInfo;
  effort: Effort;
  apiKey: string;
  messages: ChatRequestMessage[];
  /** Ends the call to the Provider when it aborts. */
  signal: AbortSignal;
  providerFetch: typeof fetch;
}

/** Asks the Model, and streams its Answer in the same format as Demo mode. */
export const streamLiveAnswer = ({
  providerId,
  model,
  effort,
  apiKey,
  messages,
  signal,
  providerFetch,
}: LiveAnswerOptions): Response => {
  const adapter = providerAdapters[providerId];
  // The request's signal misses a reader that only stops listening.
  const cancellation = new AbortController();
  const result = streamText({
    model: adapter.createModel({
      apiKey,
      modelId: model.id,
      fetch: providerFetch,
    }),
    instructions: LIVE_SYSTEM_PROMPT,
    messages: toModelMessages(messages),
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    ...(model.isReasoning ? { reasoning: effort } : {}),
    providerOptions: {
      ...adapter.providerOptions,
      ...(model.isReasoning ? adapter.reasoningProviderOptions : {}),
    },
    // The person should see a failure, not a silent wait.
    maxRetries: 0,
    abortSignal: AbortSignal.any([signal, cancellation.signal]),
    // The default logs the whole error, whose message may hold the API key.
    onError: () => {},
  });

  const getErrorCode = (error: unknown): ErrorCode => {
    if (!APICallError.isInstance(error)) {
      return "unknown";
    }
    // No status means the Provider couldn't be reached.
    return error.statusCode === undefined
      ? "provider_unavailable"
      : adapter.getErrorCode(error.statusCode, error.data);
  };

  /** Sends the browser the Error code, and logs it: nothing the Provider wrote. */
  const reportError = (error: unknown): ErrorCode => {
    const code = getErrorCode(error);
    const status = APICallError.isInstance(error) ? error.statusCode : "";

    console.error("The call to the Provider failed:", code, status ?? "");
    return code;
  };

  const stream = toUIMessageStream({
    stream: result.stream,
    messageMetadata: ({ part }): ChatMessageMetadata | undefined =>
      part.type === "finish" && part.finishReason === "length"
        ? { isCutOff: true }
        : undefined,
    onError: reportError,
  });

  return createUIMessageStreamResponse({
    stream: onStreamCancel(dropCustomChunks(stream), () =>
      cancellation.abort(),
    ),
  });
};
