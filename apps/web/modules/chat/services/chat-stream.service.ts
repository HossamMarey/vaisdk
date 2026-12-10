import "server-only";

import { createUIMessageStreamResponse } from "ai";

import { API_KEY_HEADER, findModel, isProviderId } from "@sahm/shared";
import type {
  ChatRequest,
  ChatRequestError,
  ChatRequestErrorResponse,
} from "@sahm/shared";
import { chooseScriptedAnswer } from "@sahm/shared/demo";
import type { ChooseScriptedAnswer } from "@sahm/shared/demo";

import { readChatRequest } from "./chat-request.service";
import { streamLiveAnswer } from "./live-answer.service";
import { replayScriptedAnswer } from "./replay.service";
import { paceRealistically } from "./replay-pacer.service";
import type { ReplayPacer } from "./replay-pacer.service";

export interface ChatHandlerOptions {
  /** Sets the replay's speed. Tests pass one that never waits on real time. */
  pace?: ReplayPacer;
  chooseAnswer?: ChooseScriptedAnswer;
  /** Reaches the Provider. Tests pass a stand-in for its server. */
  providerFetch?: typeof fetch;
}

const turnDown = (error: ChatRequestError, status: number) =>
  Response.json({ error } satisfies ChatRequestErrorResponse, { status });

/** Checks what a Live mode request asks for, then asks the Model. */
const answerLive = (
  chatRequest: Extract<ChatRequest, { mode: "live" }>,
  request: Request,
  providerFetch: typeof fetch,
): Response => {
  const { provider, effort, messages } = chatRequest;

  if (!isProviderId(provider)) {
    return turnDown("unknown_provider", 400);
  }
  const model = findModel(provider, chatRequest.model);

  if (!model) {
    return turnDown("unknown_model", 400);
  }
  const apiKey = request.headers.get(API_KEY_HEADER)?.trim();

  if (!apiKey) {
    return turnDown("invalid_key", 401);
  }

  return streamLiveAnswer({
    providerId: provider,
    model,
    effort,
    apiKey,
    messages,
    signal: request.signal,
    providerFetch,
  });
};

/** Builds the handler of the chat route: a request in, a streamed Answer out. */
export const createChatHandler =
  ({
    pace = paceRealistically,
    chooseAnswer = chooseScriptedAnswer,
    providerFetch = fetch,
  }: ChatHandlerOptions = {}) =>
  async (request: Request): Promise<Response> => {
    const result = await readChatRequest(request);

    if ("error" in result) {
      return turnDown(result.error, 400);
    }
    if (result.chatRequest.mode === "live") {
      return answerLive(result.chatRequest, request, providerFetch);
    }

    const { answer, isExactMatch } = chooseAnswer(result.chatRequest.messages);

    return createUIMessageStreamResponse({
      stream: replayScriptedAnswer(answer, {
        isSample: !isExactMatch,
        pace,
        signal: request.signal,
      }),
    });
  };
