import { afterEach, describe, expect, it, vi } from "vitest";

import type { ScriptedAnswer, ScriptedAnswerStep } from "@sahm/shared/demo";

import {
  buildChatRequest,
  createChatTestServer,
  joinText,
  readChunks,
  userMessage,
} from "./chat-test-server";
import { POST } from "./route";

const askInDemoMode = (text: string) =>
  createChatTestServer().handle(
    buildChatRequest({ mode: "demo", messages: [userMessage(text)] }),
  );

describe("POST /api/chat in Demo mode", () => {
  it("streams the quadratic formula Scripted answer piece by piece", async () => {
    const response = await askInDemoMode("Explain the quadratic formula");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/event-stream");

    const chunks = await readChunks(response);
    const types = chunks.map((chunk) => chunk.type);
    const text = joinText(chunks);

    expect(types.slice(0, 2)).toEqual(["start", "text-start"]);
    expect(types.slice(-2)).toEqual(["text-end", "finish"]);
    expect(
      types.filter((type) => type === "text-delta").length,
    ).toBeGreaterThan(50);
    // Block math, inline math and a table.
    expect(text).toContain("$$\nx = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}\n$$");
    expect(text).toContain("$ax^2 + bx + c = 0$");
    expect(text).toMatch(/\n\|[ :-]+\|[ :|-]+\n/);
  });

  it("streams the Arabic React 19 Scripted answer with its Tool call, Sources, Citations, and TypeScript code", async () => {
    const response = await askInDemoMode(
      "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر",
    );

    expect(response.status).toBe(200);

    const chunks = await readChunks(response);
    const nonDeltaTypes = chunks
      .filter((chunk) => chunk.type !== "text-delta")
      .map((chunk) => chunk.type);
    const sourceChunks = chunks.filter((chunk) => chunk.type === "source-url");
    const text = joinText(chunks);

    expect(nonDeltaTypes.slice(0, 3)).toEqual([
      "start",
      "tool-input-available",
      "tool-output-available",
    ]);
    expect(sourceChunks.length).toBeGreaterThanOrEqual(3);
    expect(nonDeltaTypes.indexOf("source-url")).toBeLessThan(
      nonDeltaTypes.indexOf("text-start"),
    );
    expect(nonDeltaTypes.slice(-2)).toEqual(["text-end", "finish"]);

    expect(text).toMatch(/```tsx?\n/);
  });

  it("puts each React 19 claim's Source at the position its Citation names", async () => {
    const chunks = await readChunks(
      await askInDemoMode("ابحث عن أحدث مميزات React 19 ولخصها مع المصادر"),
    );
    const urls = chunks.flatMap((chunk) =>
      chunk.type === "source-url" ? [chunk.url] : [],
    );
    /** Every line of prose with a Citation, and the pages its numbers lead to. */
    const citingLines = joinText(chunks)
      .replace(/```[\s\S]*?```/g, "")
      .split("\n")
      .filter((line) => /\[\d+\]/.test(line))
      .map((line) => ({
        line,
        pages: Array.from(
          line.matchAll(/\[(\d+)\]/g),
          ([, number]) => urls[Number(number) - 1],
        ),
      }));

    // Each page was read to check that it says what the line claims.
    const release = "https://react.dev/blog/2024/12/05/react-19";
    const actionState = "https://react.dev/reference/react/useActionState";
    const use = "https://react.dev/reference/react/use";
    const optimistic = "https://react.dev/reference/react/useOptimistic";
    const claim = (about: string, ...pages: string[]) => ({
      line: expect.stringContaining(about) as string,
      pages,
    });

    expect(citingLines).toEqual([
      claim("أضاف **React 19**", release),
      claim("**الإجراءات (Actions):**", release),
      claim("**الخطاف `useActionState`:**", actionState),
      claim("**الخطاف `useOptimistic`:**", optimistic),
      claim("**واجهة `use()`:**", use),
      claim("**تمرير `ref` كخاصية عادية:**", release),
      claim("مكونات الخادم", release, actionState, use),
    ]);
    // No Source is left without a Citation, or sent twice.
    expect(urls).toEqual([release, actionState, use, optimistic]);
  });
});

/** The chunks of a replay of these steps, leaving out the pieces of text. */
const replaySteps = async (steps: ScriptedAnswerStep[]) => {
  const answer: ScriptedAnswer = {
    id: "search",
    language: "en",
    prompt: "Search the web",
    keywords: ["search"],
    steps,
  };
  const response = await createChatTestServer({
    chooseAnswer: () => ({ answer, isExactMatch: true }),
  }).handle(
    buildChatRequest({ mode: "demo", messages: [userMessage("Search")] }),
  );

  return (await readChunks(response)).filter(
    (chunk) => chunk.type !== "text-delta",
  );
};

const SOURCES = [
  {
    title: "First page",
    url: "https://example.com/first",
    snippet: "One.",
  },
  {
    title: "Second page",
    url: "https://example.com/second",
    snippet: "Two.",
  },
];

const search = {
  type: "tool-call",
  toolName: "webSearch",
  input: { query: "streaming" },
} as const;

describe("POST /api/chat replaying a Tool call", () => {
  it("sends the call, its result, its Sources, then the text", async () => {
    const chunks = await replaySteps([
      { ...search, result: { sources: SOURCES } },
      { type: "text", text: "Found it [1]." },
    ]);

    expect(chunks).toMatchObject([
      { type: "start" },
      {
        type: "tool-input-available",
        toolName: "webSearch",
        input: { query: "streaming" },
      },
      { type: "tool-output-available", output: { sources: SOURCES } },
      {
        type: "source-url",
        title: "First page",
        url: "https://example.com/first",
      },
      {
        type: "source-url",
        title: "Second page",
        url: "https://example.com/second",
      },
      { type: "text-start" },
      { type: "text-end" },
      { type: "finish" },
    ]);

    const [, call, result, first, second] = chunks;

    expect(result).toHaveProperty(
      "toolCallId",
      call && "toolCallId" in call ? call.toolCallId : "no call",
    );
    expect(first).not.toHaveProperty(
      "sourceId",
      second && "sourceId" in second ? second.sourceId : "no source",
    );
  });

  it("sends the error of a Tool call that fails", async () => {
    const chunks = await replaySteps([
      { ...search, error: "The search timed out." },
    ]);

    expect(chunks).toMatchObject([
      { type: "start" },
      { type: "tool-input-available" },
      { type: "tool-output-error", errorText: "The search timed out." },
      { type: "finish" },
    ]);
  });
});

const message = userMessage("a secret question");
const answer = {
  id: "message-2",
  role: "assistant",
  parts: [{ type: "text", text: "a secret answer", state: "done" }],
};

describe("POST /api/chat with a bad request", () => {
  it.each([
    ["a body that isn't JSON", "a secret {", "invalid_json"],
    ["a body that isn't an object", ["a secret"], "invalid_request"],
    ["no mode", { messages: [message] }, "invalid_request"],
    [
      "an unknown mode",
      { mode: "a secret", messages: [message] },
      "invalid_request",
    ],
    ["no Messages", { mode: "demo" }, "invalid_request"],
    [
      "an empty Conversation",
      { mode: "demo", messages: [] },
      "invalid_request",
    ],
    [
      "a Message that isn't in the UI message format",
      { mode: "demo", messages: [{ role: "user", content: "a secret" }] },
      "invalid_request",
    ],
    [
      "a Message with an unknown role",
      { mode: "demo", messages: [{ ...message, role: "system" }] },
      "invalid_request",
    ],
    [
      "a text part without text",
      {
        mode: "demo",
        messages: [{ ...message, parts: [{ type: "text", body: "a secret" }] }],
      },
      "invalid_request",
    ],
    [
      "a last Message from the assistant",
      { mode: "demo", messages: [message, answer] },
      "invalid_request",
    ],
    [
      "a last Message without a text part",
      { mode: "demo", messages: [{ ...message, parts: [] }] },
      "invalid_request",
    ],
    [
      "a last Message with only blank text",
      { mode: "demo", messages: [userMessage(" \n\t ")] },
      "invalid_request",
    ],
    [
      "a body over the size limit",
      { mode: "demo", messages: [userMessage("a secret ".repeat(60_000))] },
      "request_too_large",
    ],
  ])("answers %s with a 400 that doesn't repeat it", async (_, body, error) => {
    const response = await POST(buildChatRequest(body));
    const text = await response.text();

    expect(response.status).toBe(400);
    expect(JSON.parse(text)).toEqual({ error });
    expect(text).not.toContain("secret");
  });

  it.each<[string, Record<string, string>]>([
    ["no Content-Length", {}],
    ["a Content-Length that says it's small", { "content-length": "2" }],
  ])(
    "stops reading a body that passes the size limit, with %s",
    async (_, headers) => {
      const piece = new Uint8Array(64 * 1024).fill("a".charCodeAt(0));
      let sentBytes = 0;
      let isCancelled = false;
      // Far longer than the limit, and only sent as fast as it is read.
      const body = new ReadableStream<Uint8Array>({
        pull(controller) {
          if (sentBytes >= 8 * 1024 * 1024) {
            controller.close();
            return;
          }
          sentBytes += piece.length;
          controller.enqueue(piece);
        },
        cancel() {
          isCancelled = true;
        },
      });
      const init: RequestInit & { duplex: "half" } = {
        body,
        headers,
        duplex: "half",
      };

      const response = await POST(buildChatRequest("", init));

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "request_too_large" });
      expect(isCancelled).toBe(true);
      expect(sentBytes).toBeLessThan(1024 * 1024);
    },
  );

  it("accepts a Conversation that already holds Answers", async () => {
    const response = await createChatTestServer().handle(
      buildChatRequest({
        mode: "demo",
        messages: [message, answer, userMessage("And again?", "message-3")],
      }),
    );

    expect(response.status).toBe(200);
  });
});

describe("POST /api/chat in Live mode", () => {
  it("says Live mode isn't available yet", async () => {
    const response = await POST(
      buildChatRequest({ mode: "live", messages: [message] }),
    );

    expect(response.status).toBe(501);
    expect(await response.json()).toEqual({ error: "live_mode_unavailable" });
  });
});

/** The real route at its real speed, with the clock under the test's control. */
describe("POST /api/chat as time passes", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const ask = (signal?: AbortSignal) => {
    vi.useFakeTimers();

    return POST(
      buildChatRequest(
        { mode: "demo", messages: [userMessage("Solve a quadratic equation")] },
        signal ? { signal } : {},
      ),
    );
  };

  it("sends the Answer gradually, in a few seconds", async () => {
    let isFinished = false;
    const chunks = readChunks(await ask()).then((all) => {
      isFinished = true;
      return all;
    });

    await vi.advanceTimersByTimeAsync(2000);
    expect(isFinished).toBe(false);

    await vi.advanceTimersByTimeAsync(30_000);
    expect(isFinished).toBe(true);
    expect((await chunks).at(-1)).toMatchObject({ type: "finish" });
  });

  it("ends the stream and leaves no timer when the request is aborted", async () => {
    const abort = new AbortController();
    const chunks = readChunks(await ask(abort.signal));

    await vi.advanceTimersByTimeAsync(2000);
    expect(vi.getTimerCount()).toBe(1);

    abort.abort();
    // The stream ends without the clock moving again.
    const received = await chunks;

    expect(joinText(received)).toContain("quadratic");
    expect(received.at(-1)).toMatchObject({ type: "text-delta" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("leaves no timer when the reader stops listening", async () => {
    const reader = (await ask()).body?.getReader();

    await reader?.read();
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(1);

    await reader?.cancel();
    // The cancellation travels back through the stream, without time passing.
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
