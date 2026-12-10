import "server-only";

import { createUIMessageStreamResponse } from "ai";

import type { ChatRequestError, ChatRequestErrorResponse } from "@sahm/shared";
import { chooseScriptedAnswer } from "@sahm/shared/demo";
import type { ChooseScriptedAnswer } from "@sahm/shared/demo";

import { readChatRequest } from "./chat-request.service";
import { replayScriptedAnswer } from "./replay.service";
import { paceRealistically } from "./replay-pacer.service";
import type { ReplayPacer } from "./replay-pacer.service";

export interface ChatHandlerOptions {
  /** Sets the replay's speed. Tests pass one that never waits on real time. */
  pace?: ReplayPacer;
  chooseAnswer?: ChooseScriptedAnswer;
}

const turnDown = (error: ChatRequestError, status: number) =>
  Response.json({ error } satisfies ChatRequestErrorResponse, { status });

/** Builds the handler of the chat route: a request in, a streamed Answer out. */
export const createChatHandler =
  ({
    pace = paceRealistically,
    chooseAnswer = chooseScriptedAnswer,
  }: ChatHandlerOptions = {}) =>
  async (request: Request): Promise<Response> => {
    const result = await readChatRequest(request);

    if ("error" in result) {
      return turnDown(result.error, 400);
    }
    const { mode, messages } = result.chatRequest;

    if (mode === "live") {
      return turnDown("live_mode_unavailable", 501);
    }

    const { answer, isExactMatch } = chooseAnswer(messages);

    return createUIMessageStreamResponse({
      stream: replayScriptedAnswer(answer, {
        isSample: !isExactMatch,
        pace,
        signal: request.signal,
      }),
    });
  };
