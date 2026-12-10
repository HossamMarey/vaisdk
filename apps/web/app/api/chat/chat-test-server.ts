/**
 * The test setup for both chat seams: the route handler alone, and the chat
 * screen connected to it. The replay never waits on real time here, and can be
 * held before any chunk.
 */
import type { UIMessageChunk } from "ai";
import { expect } from "vitest";

import { providerAdapters } from "@/common/services/provider-adapters.service";
import { createKeyCheckHandler } from "@/modules/ai-settings";
import { createChatHandler } from "@/modules/chat";
import type { ChatHandlerOptions, ReplayPacer } from "@/modules/chat";

import { createProviderStandIn, GOOD_API_KEY } from "../provider-stand-in";

const CHAT_URL = "http://localhost/api/chat";

/** Says whether to hold the replay before `next`; `sentText` is what went out. */
type HoldCondition = (next: UIMessageChunk, sentText: string) => boolean;

export const userMessage = (text: string, id = "message-1") => ({
  id,
  role: "user" as const,
  parts: [{ type: "text" as const, text }],
});

/** An Answer as Demo mode leaves it: Tool call, Source, Reasoning and text. */
export const demoAnswer = (id: string, ...text: string[]) => ({
  id,
  role: "assistant",
  parts: [
    { type: "step-start" },
    { type: "reasoning", text: "private thinking" },
    {
      type: "tool-webSearch",
      toolCallId: `${id}-search`,
      state: "output-available",
      input: { query: "a search" },
      output: { sources: [] },
    },
    { type: "source-url", sourceId: `${id}-source`, url: "https://a.test/" },
    ...text.map((piece) => ({ type: "text", text: piece, state: "done" })),
  ],
});

/** A request to the chat route. A string is sent as the body, unchanged. */
export const buildChatRequest = (body: unknown, init?: RequestInit) =>
  new Request(CHAT_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
    ...init,
  });

/**
 * A Live mode request to the chat route. `fields` replaces parts of the body,
 * and an `apiKey` of `null` sends no key.
 */
export const buildLiveRequest = (
  fields: Record<string, unknown> = {},
  {
    apiKey = GOOD_API_KEY,
    signal,
  }: { apiKey?: string | null; signal?: AbortSignal } = {},
) =>
  buildChatRequest(
    {
      mode: "live",
      provider: "google",
      model: "gemini-3.5-flash-lite",
      effort: "medium",
      messages: [userMessage("What is the capital of Egypt?")],
      ...fields,
    },
    {
      headers: {
        "content-type": "application/json",
        ...(apiKey === null ? {} : { "x-sahm-api-key": apiKey }),
      },
      ...(signal ? { signal } : {}),
    },
  );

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

/** Matches the chunk that fails a stream with this Error code. */
export const errorChunk = (code: string) => ({
  type: "error",
  errorText: expect.stringContaining(`"error":"${code}"`) as unknown,
});

export const joinText = (chunks: UIMessageChunk[]) =>
  chunks
    .map((chunk) => (chunk.type === "text-delta" ? chunk.delta : ""))
    .join("");

/** As `fetch` does: aborting rejects at once, whatever the server is doing. */
const abortable = (response: Promise<Response>, signal?: AbortSignal | null) =>
  new Promise<Response>((resolve, reject) => {
    signal?.addEventListener("abort", () => reject(signal.reason));
    response.then(resolve, reject);
  });

/**
 * The real route handlers, with no replay delay and a stand-in in place of the
 * Provider's server (`provider`).
 *
 * `holdBefore` stops the replay at a chosen point until `release` lets it go on
 * or `fail` breaks the stream there. `isReplayStopped` says whether the latest
 * replay was told to end early, and `fetch` answers the chat screen's requests,
 * for the chat route and the key check.
 */
export const createChatTestServer = (
  options: Omit<ChatHandlerOptions, "pace" | "providerFetch"> = {},
) => {
  const provider = createProviderStandIn();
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

  const handle = createChatHandler({
    ...options,
    pace,
    providerFetch: provider.fetch,
  });

  const checkKey = createKeyCheckHandler({
    adapters: providerAdapters,
    providerFetch: provider.fetch,
  });

  return {
    handle,
    provider,
    holdBefore: (condition: HoldCondition) => {
      shouldHold = condition;
    },
    release: () => resume?.(),
    isReplayStopped: () => replaySignal?.aborted ?? false,
    /** The response body errors with `failure`, as when a connection drops. */
    fail: (failure: Error) => resume?.(failure),
    fetch: (input: string | URL | Request, init?: RequestInit) => {
      const request = new Request(
        new URL(input instanceof Request ? input.url : input, CHAT_URL),
        init,
      );

      return new URL(request.url).pathname === "/api/key-check"
        ? abortable(checkKey(request), init?.signal)
        : handle(request);
    },
  };
};
