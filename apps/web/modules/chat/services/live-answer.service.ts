import "server-only";

import {
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
} from "ai";

import type {
  ChatMessageMetadata,
  ChatRequestMessage,
  Effort,
  ErrorResponse,
  ModelInfo,
  ProviderId,
} from "@sahm/shared";

import { providerAdapters } from "@/common/services/provider-adapters.service";
import { reportFailure } from "@/common/services/provider-failure.service";

import {
  LIVE_SYSTEM_PROMPT,
  MAX_OUTPUT_TOKENS,
} from "../constants/live-answer.const";
import { dropCustomChunks } from "../utils/drop-custom-chunks.util";
import { failUnfinishedAnswer } from "../utils/fail-unfinished-answer.util";
import { onStreamCancel } from "../utils/on-stream-cancel.util";
import { toModelMessages } from "../utils/to-model-messages.util";
import { reportStreamError } from "./stream-error.service";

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

/** The `errorText` the browser gets: the Error code, as JSON. */
const toErrorText = (response: ErrorResponse) => JSON.stringify(response);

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

  const stream = toUIMessageStream({
    stream: result.stream,
    messageMetadata: ({ part }): ChatMessageMetadata | undefined =>
      part.type === "finish" && part.finishReason === "length"
        ? { isCutOff: true }
        : undefined,
    onError: (error) => toErrorText(reportStreamError(adapter, error)),
  });
  const answer = failUnfinishedAnswer(dropCustomChunks(stream), (code) =>
    toErrorText(reportFailure(code)),
  );

  return createUIMessageStreamResponse({
    stream: onStreamCancel(answer, () => cancellation.abort()),
  });
};
