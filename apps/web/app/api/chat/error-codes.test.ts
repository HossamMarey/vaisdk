/**
 * How each Provider's failures reach the browser: as an Error code, and nothing
 * the Provider wrote. The shapes are the ones in each Provider's docs.
 */
import { inspect } from "node:util";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GOOD_API_KEY } from "../provider-stand-in";
import {
  buildLiveRequest,
  createChatTestServer,
  joinText,
  readChunks,
} from "./chat-test-server";

/** A Provider's own message can quote the key back. */
const QUOTE = `(your key: ${GOOD_API_KEY})`;

const MODELS = {
  google: "gemini-3.5-flash-lite",
  openai: "gpt-6-luna",
  anthropic: "claude-haiku-5-5",
};
type Provider = keyof typeof MODELS;

type Server = ReturnType<typeof createChatTestServer>;

let logs: unknown[][] = [];

beforeEach(() => {
  logs = [];
  for (const method of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, method).mockImplementation((...line) => {
      logs.push(line);
    });
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Asks in Live mode, and gives the text that arrived and what the browser was
 * told went wrong. Fails if the key, quoted in the Provider's message, got out.
 */
const ask = async (server: Server, provider: Provider) => {
  const response = await server.handle(
    buildLiveRequest({ provider, model: MODELS[provider] }),
  );
  const chunks = await readChunks(response);
  const errors = chunks.flatMap((chunk) =>
    chunk.type === "error" ? [JSON.parse(chunk.errorText) as unknown] : [],
  );

  expect(JSON.stringify([[...response.headers], chunks])).not.toContain(
    GOOD_API_KEY,
  );
  expect(inspect(logs, { depth: Infinity })).not.toContain(GOOD_API_KEY);
  expect(errors).toHaveLength(1);
  return { text: joinText(chunks), failure: errors[0], chunks };
};

/** Google's envelope, in a response or an event of a stream. */
const google = (
  code: number,
  status: string,
  message = "Something is wrong.",
  details: object[] = [],
) => ({ error: { code, status, message: `${message} ${QUOTE}`, details } });

const googleReason = (reason: string) => ({
  "@type": "type.googleapis.com/google.rpc.ErrorInfo",
  reason,
  domain: "googleapis.com",
});

const openai = (code: string | null, type = "invalid_request_error") => ({
  error: { message: `Something is wrong. ${QUOTE}`, type, param: null, code },
});

const anthropic = (
  type: string,
  message = "Something is wrong.",
  details?: object,
) => ({
  type: "error",
  error: {
    type,
    message: `${message} ${QUOTE}`,
    ...(details ? { details } : {}),
  },
  request_id: "req_1",
});

type Case = [what: string, status: number, body: object, code: string];

const BEFORE_THE_STREAM: Record<Provider, Case[]> = {
  google: [
    [
      "a bad AIza key",
      400,
      google(400, "INVALID_ARGUMENT", "API key not valid.", [
        googleReason("API_KEY_INVALID"),
      ]),
      "invalid_key",
    ],
    [
      "a bad AQ. key",
      401,
      google(401, "UNAUTHENTICATED", "Invalid credentials.", [
        googleReason("ACCESS_TOKEN_TYPE_UNSUPPORTED"),
      ]),
      "invalid_key",
    ],
    [
      "a leaked key",
      403,
      google(403, "PERMISSION_DENIED", "Your API key was reported as leaked."),
      "invalid_key",
    ],
    [
      "used-up prepaid credit",
      402,
      google(402, "RESOURCE_EXHAUSTED"),
      "insufficient_quota",
    ],
    [
      "no free tier in the country",
      400,
      google(400, "FAILED_PRECONDITION"),
      "insufficient_quota",
    ],
    [
      // The words "quota" and "billing" are in an ordinary per-minute limit.
      "a rate limit",
      429,
      google(
        429,
        "RESOURCE_EXHAUSTED",
        "You exceeded your current quota, please check your plan and billing details.",
      ),
      "rate_limited",
    ],
    ["an unknown Model", 404, google(404, "NOT_FOUND"), "model_not_found"],
    [
      "too many input tokens",
      400,
      google(
        400,
        "INVALID_ARGUMENT",
        "The input token count (35868) exceeds the maximum number of tokens allowed (32768).",
      ),
      "context_too_long",
    ],
    [
      "more input than the Model supports",
      400,
      google(
        400,
        "INVALID_ARGUMENT",
        "Unable to submit request because the input token count is 9 but model only supports up to 8.",
      ),
      "context_too_long",
    ],
    [
      "an input context that is too long",
      500,
      google(500, "INTERNAL", "Your input context is too long."),
      "context_too_long",
    ],
    ["an overload", 503, google(503, "UNAVAILABLE"), "provider_unavailable"],
    ["a server error", 500, google(500, "INTERNAL"), "provider_unavailable"],
    [
      "a timeout",
      504,
      google(504, "DEADLINE_EXCEEDED"),
      "provider_unavailable",
    ],
    ["some other bad request", 400, google(400, "INVALID_ARGUMENT"), "unknown"],
  ],
  openai: [
    ["a bad key", 401, openai("invalid_api_key"), "invalid_key"],
    ["no key", 401, openai(null), "invalid_key"],
    ...[
      "credit_balance_exhausted",
      "organization_spend_limit_exceeded",
      "project_spend_limit_exceeded",
      "api_key_spend_limit_exceeded",
      "organization_usage_limit_exceeded",
      "insufficient_quota",
      "billing_hard_limit_reached",
    ].map((code): Case => [code, 429, openai(code), "insufficient_quota"]),
    [
      "an insufficient_quota type with no code",
      429,
      openai(null, "insufficient_quota"),
      "insufficient_quota",
    ],
    ["a rate limit", 429, openai("rate_limit_exceeded"), "rate_limited"],
    [
      "a request to slow down",
      429,
      openai("slow_down", "rate_limit_error"),
      "rate_limited",
    ],
    ["an unknown Model", 404, openai("model_not_found"), "model_not_found"],
    [
      "a Model the key can't use",
      400,
      openai("model_not_found"),
      "model_not_found",
    ],
    [
      "too long a Conversation",
      400,
      openai("context_length_exceeded"),
      "context_too_long",
    ],
    ...["invalid_prompt", "bio_policy", "misalignment_policy_violation"].map(
      (code): Case => [code, 400, openai(code), "content_filtered"],
    ),
    [
      "an overload",
      503,
      openai("server_is_overloaded", "service_unavailable_error"),
      "provider_unavailable",
    ],
    ["a server error", 500, openai(null), "provider_unavailable"],
    ["some other bad request", 400, openai("invalid_value"), "unknown"],
  ],
  anthropic: [
    ["a bad key", 401, anthropic("authentication_error"), "invalid_key"],
    [
      "a key without permission",
      403,
      anthropic("permission_error"),
      "invalid_key",
    ],
    ["a billing error", 402, anthropic("billing_error"), "insufficient_quota"],
    [
      "too little credit",
      400,
      anthropic(
        "invalid_request_error",
        "Your credit balance is too low to access the Anthropic API.",
      ),
      "insufficient_quota",
    ],
    [
      "the person's own spend limit",
      400,
      anthropic(
        "invalid_request_error",
        "You have reached your specified API usage limits.",
      ),
      "insufficient_quota",
    ],
    [
      "a workspace's spend limit",
      400,
      anthropic(
        "invalid_request_error",
        "You have reached your specified workspace API usage limits.",
      ),
      "insufficient_quota",
    ],
    [
      "the tier's spend cap",
      429,
      anthropic("rate_limit_error", "Spend limit reached.", {
        error_code: "enforced_spend_limit_reached",
      }),
      "insufficient_quota",
    ],
    ["a rate limit", 429, anthropic("rate_limit_error"), "rate_limited"],
    ["an unknown Model", 404, anthropic("not_found_error"), "model_not_found"],
    [
      "too long a prompt",
      400,
      anthropic("invalid_request_error", "prompt is too long: 9 > 8"),
      "context_too_long",
    ],
    [
      "too large a request",
      413,
      anthropic("request_too_large"),
      "context_too_long",
    ],
    ["an overload", 529, anthropic("overloaded_error"), "provider_unavailable"],
    ["a server error", 500, anthropic("api_error"), "provider_unavailable"],
    ["a timeout", 504, anthropic("timeout_error"), "provider_unavailable"],
    [
      "some other bad request",
      400,
      anthropic("invalid_request_error"),
      "unknown",
    ],
  ],
};

describe.each(Object.keys(BEFORE_THE_STREAM) as Provider[])(
  "a refusal from %s before any of the Answer",
  (provider) => {
    it.each(BEFORE_THE_STREAM[provider])(
      "for %s (%i) gives its Error code",
      async (_, status, body, code) => {
        const server = createChatTestServer();
        server.provider.respondWith(status, body);

        const { failure } = await ask(server, provider);

        expect(failure).toHaveProperty("error", code);
      },
    );
  },
);

/** An error event as each Provider writes it inside a stream. */
type StreamCase = [what: string, event: object, code: string];

const IN_THE_STREAM: Record<Provider, StreamCase[]> = {
  google: [
    ["an overload", google(503, "UNAVAILABLE"), "provider_unavailable"],
    ["a rate limit", google(429, "RESOURCE_EXHAUSTED"), "rate_limited"],
  ],
  openai: [
    [
      "a server error",
      {
        type: "error",
        sequence_number: 6,
        code: "server_error",
        message: QUOTE,
        param: null,
      },
      "provider_unavailable",
    ],
    [
      "a rate limit",
      {
        type: "response.failed",
        sequence_number: 6,
        response: { error: { code: "rate_limit_exceeded", message: QUOTE } },
      },
      "rate_limited",
    ],
    [
      "used-up credit",
      {
        type: "error",
        sequence_number: 6,
        code: "credit_balance_exhausted",
        message: QUOTE,
        param: null,
      },
      "insufficient_quota",
    ],
    [
      "too long a Conversation",
      {
        type: "error",
        sequence_number: 6,
        code: "context_length_exceeded",
        message: QUOTE,
        param: null,
      },
      "context_too_long",
    ],
  ],
  anthropic: [
    ["an overload", anthropic("overloaded_error"), "provider_unavailable"],
    ["a rate limit", anthropic("rate_limit_error"), "rate_limited"],
    ["a server error", anthropic("api_error"), "provider_unavailable"],
  ],
};

describe.each(Object.keys(IN_THE_STREAM) as Provider[])(
  "a failure inside a stream from %s",
  (provider) => {
    it.each(IN_THE_STREAM[provider])(
      "for %s, after some text, gives its Error code and keeps the text",
      async (_, event, code) => {
        const server = createChatTestServer();
        server.provider.answerWith("Half an ", "Answer");
        server.provider.endWith(event);

        const { text, failure } = await ask(server, provider);

        expect(text).toBe("Half an Answer");
        expect(failure).toHaveProperty("error", code);
      },
    );

    it.each(IN_THE_STREAM[provider])(
      "for %s, as the first event, gives its Error code",
      async (_, event, code) => {
        const server = createChatTestServer();
        server.provider.streamOnly(event);

        const { failure } = await ask(server, provider);

        expect(failure).toHaveProperty("error", code);
      },
    );
  },
);

describe.each(Object.keys(MODELS) as Provider[])(
  "a stream from %s that ends with no error",
  (provider) => {
    it("because of a safety filter gives content_filtered after the text", async () => {
      const server = createChatTestServer();
      server.provider.answerWith("I can't");
      server.provider.block();

      const { text, failure } = await ask(server, provider);

      expect(text).toBe("I can't");
      expect(failure).toEqual({ error: "content_filtered" });
    });

    it("before the Answer is complete gives provider_unavailable", async () => {
      const server = createChatTestServer();
      server.provider.answerWith("Half an ");
      server.provider.endWith();

      const { text, failure } = await ask(server, provider);

      expect(text).toBe("Half an ");
      expect(failure).toEqual({ error: "provider_unavailable" });
    });

    it("because the connection broke gives provider_unavailable", async () => {
      const server = createChatTestServer();
      server.provider.answerWith("Half an ", "Answer");
      server.provider.holdBefore((sentText) => sentText !== "");

      const asked = ask(server, provider);
      await vi.waitFor(() => expect(server.provider.isHeld()).toBe(true));
      server.provider.fail(new TypeError("terminated"));
      const { text, failure } = await asked;

      expect(text).toBe("Half an ");
      expect(failure).toEqual({ error: "provider_unavailable" });
    });
  },
);

describe("a prompt Google blocks before answering", () => {
  it("gives content_filtered", async () => {
    const server = createChatTestServer();
    server.provider.streamOnly({
      promptFeedback: { blockReason: "PROHIBITED_CONTENT" },
    });

    const { text, failure } = await ask(server, "google");

    expect(text).toBe("");
    expect(failure).toEqual({ error: "content_filtered" });
  });
});

const retryInfo = (retryDelay: string) => ({
  "@type": "type.googleapis.com/google.rpc.RetryInfo",
  retryDelay,
});

describe("how long a rate limit says to wait", () => {
  it.each<
    [string, Provider, object, Record<string, string>, retryAfter: number]
  >([
    [
      "Google's RetryInfo",
      "google",
      google(429, "RESOURCE_EXHAUSTED", "Slow down.", [retryInfo("56s")]),
      {},
      56,
    ],
    [
      "Google's RetryInfo with a fraction, rounded up",
      "google",
      google(429, "RESOURCE_EXHAUSTED", "Slow down.", [
        retryInfo("0.539477544s"),
      ]),
      {},
      1,
    ],
    [
      "Google's message, with no RetryInfo",
      "google",
      google(429, "RESOURCE_EXHAUSTED", "Please retry in 12.2s."),
      {},
      13,
    ],
    [
      "OpenAI's retry-after",
      "openai",
      openai("rate_limit_exceeded"),
      { "retry-after": "12" },
      12,
    ],
    [
      "Anthropic's retry-after",
      "anthropic",
      anthropic("rate_limit_error"),
      { "retry-after": "90" },
      90,
    ],
    ["10 seconds when Google gives none", "google", google(429, ""), {}, 10],
    [
      "10 seconds when OpenAI gives none",
      "openai",
      openai("rate_limit_exceeded"),
      {},
      10,
    ],
    [
      "10 seconds for a retry-after that isn't a number",
      "anthropic",
      anthropic("rate_limit_error"),
      { "retry-after": "soon" },
      10,
    ],
  ])("is %s", async (_, provider, body, headers, retryAfter) => {
    const server = createChatTestServer();
    server.provider.respondWith(429, body, headers);

    const { failure } = await ask(server, provider);

    expect(failure).toEqual({ error: "rate_limited", retryAfter });
  });
});

describe("a failure with no Error code of its own", () => {
  it("gets a short error ID, logged with the code and status only", async () => {
    const server = createChatTestServer();
    server.provider.respondWith(418, openai("teapot"));

    const { failure } = await ask(server, "openai");

    expect(failure).toEqual({
      error: "unknown",
      errorId: expect.stringMatching(/^[0-9a-f]{8}$/),
    });
    const { errorId } = failure as { errorId: string };
    expect(logs).toEqual([
      ["The call to the Provider failed:", "unknown", 418, errorId],
    ]);
  });

  it("gets a new ID each time", async () => {
    const server = createChatTestServer();
    server.provider.respondWith(418, openai("teapot"));

    const first = await ask(server, "openai");
    const second = await ask(server, "openai");

    expect(first.failure).not.toEqual(second.failure);
  });
});

describe("any other failure", () => {
  it("is logged with its code and status only", async () => {
    const server = createChatTestServer();
    server.provider.respondWith(503, openai("server_is_overloaded"));

    const { failure } = await ask(server, "openai");

    expect(failure).toEqual({ error: "provider_unavailable" });
    expect(logs).toEqual([
      ["The call to the Provider failed:", "provider_unavailable", 503],
    ]);
  });
});
