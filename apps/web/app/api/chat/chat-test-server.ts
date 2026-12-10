/**
 * The test setup for both chat seams: the route handler alone, and the chat
 * screen connected to it. The replay never waits on real time here, and can be
 * held before any chunk.
 */
import type { UIMessageChunk } from "ai";

import { createChatHandler } from "@/modules/chat";
import type { ChatHandlerOptions, ReplayPacer } from "@/modules/chat";

const CHAT_URL = "http://localhost/api/chat";

/** Says whether to hold the replay before `next`; `sentText` is what went out. */
type HoldCondition = (next: UIMessageChunk, sentText: string) => boolean;

export const userMessage = (text: string, id = "message-1") => ({
  id,
  role: "user" as const,
  parts: [{ type: "text" as const, text }],
});

/** A request to the chat route. A string is sent as the body, unchanged. */
export const buildChatRequest = (body: unknown, init?: RequestInit) =>
  new Request(CHAT_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
    ...init,
  });

/** The chunks of a UI message stream response, until the stream ends. */
export const readChunks = async (
  response: Response,
): Promise<UIMessageChunk[]> => {
  const body = await response.text();

  return body
    .split("\n\n")
    .map((event) => event.replace(/^data: /, ""))
    .filter((data) => data !== "" && data !== "[DONE]")
    .map((data) => JSON.parse(data) as UIMessageChunk);
};

export const joinText = (chunks: UIMessageChunk[]) =>
  chunks
    .map((chunk) => (chunk.type === "text-delta" ? chunk.delta : ""))
    .join("");

/**
 * The real chat route handler with no replay delay.
 *
 * `holdBefore` stops the replay at a chosen point until `release` lets it go on
 * or `fail` breaks the stream there. `isReplayStopped` says whether the latest
 * replay was told to end early, and `fetch` answers the chat screen's requests.
 */
export const createChatTestServer = (
  options: Omit<ChatHandlerOptions, "pace"> = {},
) => {
  let shouldHold: HoldCondition | undefined;
  let resume: ((failure?: Error) => void) | undefined;
  let sentText = "";
  let replaySignal: AbortSignal | undefined;

  const pace: ReplayPacer = async (next, signal) => {
    if (next.type === "start") {
      sentText = "";
      replaySignal = signal;
    }
    if (shouldHold?.(next, sentText)) {
      shouldHold = undefined;
      await new Promise<void>((resolve, reject) => {
        resume = (failure) => (failure ? reject(failure) : resolve());
        signal.addEventListener("abort", () => resolve(), { once: true });
      });
    }
    if (next.type === "text-delta") {
      sentText += next.delta;
    }
  };

  const handle = createChatHandler({ ...options, pace });

  return {
    handle,
    holdBefore: (condition: HoldCondition) => {
      shouldHold = condition;
    },
    release: () => resume?.(),
    isReplayStopped: () => replaySignal?.aborted ?? false,
    /** The response body errors with `failure`, as when a connection drops. */
    fail: (failure: Error) => resume?.(failure),
    fetch: (input: string | URL | Request, init?: RequestInit) =>
      handle(
        new Request(
          new URL(input instanceof Request ? input.url : input, CHAT_URL),
          init,
        ),
      ),
  };
};
