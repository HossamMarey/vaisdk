import { inspect } from "node:util";

import { afterEach, describe, expect, it, vi } from "vitest";

import { GOOD_API_KEY } from "../provider-stand-in";
import {
  buildLiveRequest,
  createChatTestServer,
  joinText,
  readChunks,
  userMessage,
} from "./chat-test-server";

/** Asks in Live mode, reads the whole Answer, and gives what Google got. */
const askGoogle = async (fields: Record<string, unknown> = {}) => {
  const server = createChatTestServer();

  await readChunks(await server.handle(buildLiveRequest(fields)));
  const [request, ...others] = server.provider.requests;

  expect(others).toEqual([]);
  return request!;
};

/** An Answer as Demo mode leaves it: Tool call, Source, Reasoning and text. */
const demoAnswer = (id: string, ...text: string[]) => ({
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

describe("POST /api/chat in Live mode", () => {
  it("streams the Model's Answer", async () => {
    const server = createChatTestServer();
    server.provider.answerWith("Cairo is ", "the capital.");

    const response = await server.handle(buildLiveRequest());

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/event-stream");

    const chunks = await readChunks(response);

    expect(joinText(chunks)).toBe("Cairo is the capital.");
    expect(chunks.at(-1)).toMatchObject({ type: "finish" });
  });
});

describe("what Google receives in Live mode", () => {
  it("gets the key in a header, for the chosen Model, never in the URL", async () => {
    const request = await askGoogle({ model: "gemini-4-neon" });

    expect(request.url.pathname).toBe(
      "/v1beta/models/gemini-4-neon:streamGenerateContent",
    );
    expect(request.headers.get("x-goog-api-key")).toBe(GOOD_API_KEY);
    expect(request.url.href).not.toContain(GOOD_API_KEY);
    expect(JSON.stringify(request.body)).not.toContain(GOOD_API_KEY);
  });

  it("gets only the text of a Conversation begun in Demo mode", async () => {
    const { body } = await askGoogle({
      messages: [
        userMessage("Search for React 19", "message-1"),
        demoAnswer("message-2", "Let me look.", "Here it is [1]."),
        userMessage("And the weather?", "message-3"),
        // Stopped before any text arrived.
        demoAnswer("message-4"),
        userMessage("Thanks", "message-5"),
      ],
    });

    expect(body).toHaveProperty("contents", [
      { role: "user", parts: [{ text: "Search for React 19" }] },
      {
        role: "model",
        parts: [{ text: "Let me look." }, { text: "Here it is [1]." }],
      },
      { role: "user", parts: [{ text: "And the weather?" }] },
      { role: "user", parts: [{ text: "Thanks" }] },
    ]);
    expect(JSON.stringify(body)).not.toContain("private thinking");
    expect(body).not.toHaveProperty("tools");
  });

  it("gets the system prompt that says how to write what Sahm draws", async () => {
    const { body } = await askGoogle();
    const instructions = JSON.stringify(
      (body as { systemInstruction: unknown }).systemInstruction,
    );

    expect(instructions).toContain("language of the person's latest message");
    expect(instructions).toContain("```mermaid");
    expect(instructions).toContain("```chart");
    expect(instructions).toContain("xKey");
    expect(instructions).toContain("$$");
    expect(instructions).toContain("Never invent sources");
  });

  it.each(["low", "medium", "high"])(
    "gets the output limit and %s Effort",
    async (effort) => {
      const { body } = await askGoogle({ effort });

      expect(body).toHaveProperty("generationConfig.maxOutputTokens", 16_384);
      expect(body).toHaveProperty(
        "generationConfig.thinkingConfig.thinkingLevel",
        effort,
      );
    },
  );
});

describe("POST /api/chat with a Live mode request it can't serve", () => {
  it.each([
    ["an unknown Provider", { provider: "acme" }, "unknown_provider"],
    // "constructor" is on every object, but not on the allowlist.
    [
      "a Provider named like a property",
      { provider: "constructor" },
      "unknown_provider",
    ],
    ["an unknown Model", { model: "gemini-0" }, "unknown_model"],
    [
      "a Model that belongs to another Provider",
      { provider: "google", model: "gpt-6.1-terra" },
      "unknown_model",
    ],
    ["no Provider", { provider: undefined }, "invalid_request"],
    ["no Model", { model: undefined }, "invalid_request"],
    ["no Effort", { effort: undefined }, "invalid_request"],
    ["an unknown Effort", { effort: "max" }, "invalid_request"],
  ])("answers %s with a 400, calling nobody", async (_, fields, error) => {
    const server = createChatTestServer();

    const response = await server.handle(buildLiveRequest(fields));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error });
    expect(server.provider.requests).toEqual([]);
  });

  it.each([
    ["no key", null],
    ["a blank key", "   "],
  ])("answers %s with invalid_key, calling nobody", async (_, apiKey) => {
    // A key the server holds must never stand in for the person's.
    vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", GOOD_API_KEY);
    const server = createChatTestServer();

    const response = await server.handle(buildLiveRequest({}, { apiKey }));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "invalid_key" });
    expect(server.provider.requests).toEqual([]);
    vi.unstubAllEnvs();
  });
});

describe("stopping a Live mode Answer", () => {
  /** Starts an Answer and holds Google after its first piece. */
  const startAnswer = async (signal?: AbortSignal) => {
    const server = createChatTestServer();
    server.provider.answerWith("First", " second");
    server.provider.holdBefore((sentText) => sentText !== "");
    const response = await server.handle(
      buildLiveRequest({}, signal ? { signal } : {}),
    );
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let received = "";

    while (!received.includes("First")) {
      received += decoder.decode((await reader.read()).value);
    }
    return { server, reader };
  };

  it("ends the call to Google when the request is aborted", async () => {
    const abort = new AbortController();
    const { server, reader } = await startAnswer(abort.signal);
    expect(server.provider.isCallAborted()).toBe(false);

    abort.abort();

    expect(server.provider.isCallAborted()).toBe(true);
    while (!(await reader.read()).done);
  });

  it("ends the call to Google when the reader stops listening", async () => {
    const { server, reader } = await startAnswer();

    await reader.cancel();

    await vi.waitFor(() => expect(server.provider.isCallAborted()).toBe(true));
  });
});

/** Everything the server could have written to a log during `run`. */
const captureLogs = async (run: () => Promise<void>) => {
  const spies = (
    ["log", "info", "warn", "error", "debug", "trace"] as const
  ).map((method) => vi.spyOn(console, method).mockImplementation(() => {}));

  await run();

  return inspect(
    spies.flatMap((spy) => spy.mock.calls),
    { depth: Infinity },
  );
};

describe("the person's API key", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const FAKE_KEY = "fake-key-do-not-leak-7f3a9c";
  /** A Provider's error message can quote the key back. */
  const echoesTheKey = (code: number) => ({
    error: {
      code,
      message: `Something is wrong with ${FAKE_KEY}`,
      status: "INTERNAL",
    },
  });

  it.each([
    ["Google rejects it", undefined, "invalid_key"],
    ["Google is down", 503, "provider_unavailable"],
    ["Google fails some other way", 418, "unknown"],
  ])(
    "isn't in the response or a log when %s, only the Error code",
    async (_, status, code) => {
      const server = createChatTestServer();
      if (status) {
        server.provider.respondWith(status, echoesTheKey(status));
      }
      let chunks: unknown[] = [];
      let headers = "";

      const logs = await captureLogs(async () => {
        const response = await server.handle(
          buildLiveRequest({}, { apiKey: FAKE_KEY }),
        );

        headers = JSON.stringify([...response.headers]);
        chunks = await readChunks(response);
      });

      expect(chunks).toContainEqual({ type: "error", errorText: code });
      expect(JSON.stringify(chunks)).not.toContain(FAKE_KEY);
      expect(headers).not.toContain(FAKE_KEY);
      expect(logs).toContain(code);
      expect(logs).not.toContain(FAKE_KEY);
      expect(server.provider.requests[0]?.url.href).not.toContain(FAKE_KEY);
      // No silent retries: the person sees the failure.
      expect(server.provider.requests).toHaveLength(1);
    },
  );

  it("isn't in the response or a log when Google can't be reached", async () => {
    const server = createChatTestServer();
    server.provider.goOffline();
    let chunks: unknown[] = [];

    const logs = await captureLogs(async () => {
      chunks = await readChunks(
        await server.handle(buildLiveRequest({}, { apiKey: FAKE_KEY })),
      );
    });

    expect(chunks).toContainEqual({
      type: "error",
      errorText: "provider_unavailable",
    });
    expect(logs).not.toContain(FAKE_KEY);
  });
});
