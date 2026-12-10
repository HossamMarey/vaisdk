/** Live mode with the Providers that followed Google, on the same path. */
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

const CONVERSATION = [
  userMessage("Search for React 19", "message-1"),
  demoAnswer("message-2", "Here it is [1]."),
  userMessage("Thanks", "message-3"),
];

/** Asks in Live mode, reads the whole Answer, and gives what was sent. */
const ask = async (fields: Record<string, unknown>) => {
  const server = createChatTestServer();

  await readChunks(await server.handle(buildLiveRequest(fields)));
  const [request, ...others] = server.provider.requests;

  expect(others).toEqual([]);
  return { ...request!, body: request!.body as Record<string, unknown> };
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const FAKE_KEY = "fake-key-do-not-leak-7f3a9c";

/** Asks with the fake key, and gives all the server sent back or logged. */
const askWithFakeKey = async (
  server: ReturnType<typeof createChatTestServer>,
  fields: Record<string, unknown>,
) => {
  const spies = (
    ["log", "info", "warn", "error", "debug", "trace"] as const
  ).map((method) => vi.spyOn(console, method).mockImplementation(() => {}));
  const response = await server.handle(
    buildLiveRequest(fields, { apiKey: FAKE_KEY }),
  );
  const chunks = await readChunks(response);

  return {
    chunks,
    sent: JSON.stringify([[...response.headers], chunks]),
    logged: inspect(
      spies.flatMap((spy) => spy.mock.calls),
      { depth: Infinity },
    ),
  };
};

const CASES = [
  {
    name: "OpenAI",
    provider: "openai",
    model: "gpt-6-luna",
    url: "https://api.openai.com/v1/responses",
    keyHeader: ["authorization", `Bearer ${GOOD_API_KEY}`] as const,
    baseUrlVariable: "OPENAI_BASE_URL",
    outputLimit: "max_output_tokens",
    effortField: "reasoning.effort",
    getTurns: (body: Record<string, unknown>) =>
      (body.input as { role: string }[]).filter(
        ({ role }) => role !== "developer",
      ),
    turns: [
      {
        role: "user",
        content: [{ type: "input_text", text: "Search for React 19" }],
      },
      { role: "assistant", content: "Here it is [1]." },
      { role: "user", content: [{ type: "input_text", text: "Thanks" }] },
    ],
  },
  {
    name: "Anthropic",
    provider: "anthropic",
    model: "claude-haiku-5-5",
    url: "https://api.anthropic.com/v1/messages",
    keyHeader: ["x-api-key", GOOD_API_KEY] as const,
    baseUrlVariable: "ANTHROPIC_BASE_URL",
    outputLimit: "max_tokens",
    effortField: "output_config.effort",
    getTurns: (body: Record<string, unknown>) => body.messages,
    turns: [
      {
        role: "user",
        content: [{ type: "text", text: "Search for React 19" }],
      },
      {
        role: "assistant",
        content: [{ type: "text", text: "Here it is [1]." }],
      },
      { role: "user", content: [{ type: "text", text: "Thanks" }] },
    ],
  },
];

describe.each(CASES)("POST /api/chat with $name", (expected) => {
  const { provider, model } = expected;

  it("streams the Model's Answer to its end", async () => {
    const server = createChatTestServer();
    server.provider.answerWith("Cairo is ", "the capital.");

    const response = await server.handle(buildLiveRequest({ provider, model }));

    expect(response.status).toBe(200);
    const chunks = await readChunks(response);
    expect(joinText(chunks)).toBe("Cairo is the capital.");
    expect(chunks.at(-1)).toMatchObject({
      type: "finish",
      finishReason: "stop",
    });
    // Only the Answer: nothing the Provider says about the call itself.
    expect(chunks.map(({ type }) => type)).toEqual([
      "start",
      "start-step",
      "text-start",
      "text-delta",
      "text-delta",
      "text-end",
      "finish-step",
      "finish",
    ]);
  });

  it("sends the key in its own header, never in the URL or body", async () => {
    const request = await ask({ provider, model });

    expect(request.url.href).toBe(expected.url);
    expect(request.headers.get(expected.keyHeader[0])).toBe(
      expected.keyHeader[1],
    );
    expect(JSON.stringify(request.body)).not.toContain(GOOD_API_KEY);
    expect(request.body).toHaveProperty("model", model);
  });

  it("sends the key nowhere else, whatever the server's environment says", async () => {
    vi.stubEnv(expected.baseUrlVariable, "https://elsewhere.test/v1");

    const request = await ask({ provider, model });

    expect(request.url.href).toBe(expected.url);
  });

  it("sends only the Conversation's text, with the system prompt", async () => {
    const { body } = await ask({ provider, model, messages: CONVERSATION });

    expect(expected.getTurns(body)).toEqual(expected.turns);
    expect(JSON.stringify(body)).not.toContain("private thinking");
    expect(JSON.stringify(body)).toContain("```mermaid");
    expect(body).not.toHaveProperty("tools");
  });

  it.each(["low", "medium", "high"])(
    "sends the output limit and %s Effort",
    async (effort) => {
      const { body } = await ask({ provider, model, effort });

      expect(body).toHaveProperty(expected.outputLimit, 16_384);
      expect(body).toHaveProperty(expected.effortField, effort);
    },
  );

  /** Starts an Answer and holds the Provider after its first piece. */
  const startAnswer = async (signal?: AbortSignal) => {
    const server = createChatTestServer();
    server.provider.answerWith("First", " second");
    server.provider.holdBefore((sentText) => sentText !== "");
    const response = await server.handle(
      buildLiveRequest({ provider, model }, signal ? { signal } : {}),
    );
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let received = "";

    while (!received.includes("First")) {
      const { done, value } = await reader.read();

      if (done) {
        throw new Error(`The Answer ended before its text: ${received}`);
      }
      received += decoder.decode(value, { stream: true });
    }
    return { server, reader };
  };

  it("ends the call when the request is aborted", async () => {
    const abort = new AbortController();
    const { server, reader } = await startAnswer(abort.signal);
    expect(server.provider.isCallAborted()).toBe(false);

    abort.abort();

    expect(server.provider.isCallAborted()).toBe(true);
    while (!(await reader.read()).done);
  });

  it("ends the call when the reader stops listening", async () => {
    const { server, reader } = await startAnswer();

    await reader.cancel();

    await vi.waitFor(() => expect(server.provider.isCallAborted()).toBe(true));
  });

  /** A Provider's error message can quote the key back. */
  const quotesTheKey = {
    error: { type: "api_error", message: `Wrong with ${FAKE_KEY}` },
  };

  it.each([
    ["rejects it", undefined, "invalid_key"],
    ["forbids it", 403, "invalid_key"],
    ["is down", 503, "provider_unavailable"],
    ["fails some other way", 418, "unknown"],
  ])(
    "keeps the key out of the response and logs when the Provider %s",
    async (_, status, code) => {
      const server = createChatTestServer();
      if (status) {
        server.provider.respondWith(status, quotesTheKey);
      }

      const { chunks, sent, logged } = await askWithFakeKey(server, {
        provider,
        model,
      });

      expect(chunks).toContainEqual({ type: "error", errorText: code });
      expect(sent).not.toContain(FAKE_KEY);
      expect(logged).toContain(code);
      expect(logged).not.toContain(FAKE_KEY);
      // One call and no silent retry, to the Provider chosen and no other.
      expect(server.provider.requests.map(({ url }) => url.href)).toEqual([
        expected.url,
      ]);
    },
  );

  it("keeps the key out of the response and logs when the Provider can't be reached", async () => {
    const server = createChatTestServer();
    server.provider.goOffline();

    const { chunks, sent, logged } = await askWithFakeKey(server, {
      provider,
      model,
    });

    expect(chunks).toContainEqual({
      type: "error",
      errorText: "provider_unavailable",
    });
    expect(sent).not.toContain(FAKE_KEY);
    expect(logged).not.toContain(FAKE_KEY);
  });
});

describe("what OpenAI receives", () => {
  const OPENAI = { provider: "openai", model: "gpt-6-luna" };

  it("is asked not to store the response", async () => {
    const { body } = await ask(OPENAI);

    expect(body).toHaveProperty("store", false);
  });

  it("isn't asked for Reasoning summaries, which ordinary keys can't have", async () => {
    const { body } = await ask(OPENAI);

    expect(body.reasoning).toEqual({ effort: "medium" });
  });
});
