/**
 * Stands in for a Provider's server in tests. The handlers are given its
 * `fetch`, so the AI SDK runs for real and nothing leaves the machine.
 */

/** The only key the stand-in accepts. Any other gets the Provider's refusal. */
export const GOOD_API_KEY = "stand-in-good-key";

/** What the stand-in was asked, as the Provider would see it. */
export interface ProviderRequest {
  url: URL;
  method: string;
  headers: Headers;
  /** The parsed JSON body, if there was one. */
  body: unknown;
  signal: AbortSignal | undefined;
}

/** How one Provider speaks. Add one for each Provider on the allowlist. */
interface ProviderDialect {
  host: string;
  getApiKey: (headers: Headers) => string | null;
  /** Whether this is the request for the list of Models, not for an Answer. */
  isModelList: (request: ProviderRequest) => boolean;
  modelList: () => Response;
  rejectedKey: () => Response;
  /** The events a streamed Answer opens with, before any text. */
  startEvents: () => object[];
  /** One piece of the Answer's text. */
  textEvent: (text: string) => object;
  /** The events that say the Answer is complete. */
  endEvents: () => object[];
}

const googleCandidate = (text: string, finishReason?: string) => ({
  candidates: [
    {
      content: { parts: [{ text }], role: "model" },
      index: 0,
      ...(finishReason ? { finishReason } : {}),
    },
  ],
});

const GOOGLE: ProviderDialect = {
  host: "generativelanguage.googleapis.com",
  getApiKey: (headers) => headers.get("x-goog-api-key"),
  isModelList: ({ method, url }) =>
    method === "GET" && url.pathname === "/v1beta/models",
  modelList: () =>
    Response.json({ models: [{ name: "models/gemini-3.5-flash-lite" }] }),
  // Google answers a bad key with a 400, not a 401.
  rejectedKey: () =>
    Response.json(
      {
        error: {
          code: 400,
          message: "API key not valid. Please pass a valid API key.",
          status: "INVALID_ARGUMENT",
          details: [
            {
              "@type": "type.googleapis.com/google.rpc.ErrorInfo",
              reason: "API_KEY_INVALID",
              domain: "googleapis.com",
              metadata: { service: "generativelanguage.googleapis.com" },
            },
          ],
        },
      },
      { status: 400 },
    ),
  startEvents: () => [],
  textEvent: (text) => googleCandidate(text),
  endEvents: () => [
    {
      ...googleCandidate("", "STOP"),
      usageMetadata: {
        promptTokenCount: 10,
        candidatesTokenCount: 10,
        totalTokenCount: 20,
      },
    },
  ],
};

/** The Responses API. */
const OPENAI: ProviderDialect = {
  host: "api.openai.com",
  getApiKey: (headers) =>
    /^Bearer (.+)$/.exec(headers.get("authorization") ?? "")?.[1] ?? null,
  isModelList: ({ method, url }) =>
    method === "GET" && url.pathname === "/v1/models",
  modelList: () =>
    Response.json({
      object: "list",
      data: [{ id: "gpt-6-luna", object: "model", owned_by: "system" }],
    }),
  rejectedKey: () =>
    Response.json(
      {
        error: {
          message: "Incorrect API key provided: sk-proj-********abcd.",
          type: "invalid_request_error",
          param: null,
          code: "invalid_api_key",
        },
      },
      { status: 401 },
    ),
  startEvents: () => [
    {
      type: "response.created",
      response: { id: "resp_1", created_at: 1, model: "gpt-6-luna" },
    },
    {
      type: "response.output_item.added",
      output_index: 0,
      item: { type: "message", id: "msg_1" },
    },
  ],
  textEvent: (text) => ({
    type: "response.output_text.delta",
    item_id: "msg_1",
    output_index: 0,
    content_index: 0,
    delta: text,
  }),
  endEvents: () => [
    {
      type: "response.output_item.done",
      output_index: 0,
      item: { type: "message", id: "msg_1" },
    },
    {
      type: "response.completed",
      response: { usage: { input_tokens: 10, output_tokens: 10 } },
    },
  ],
};

/** The Messages API. */
const ANTHROPIC: ProviderDialect = {
  host: "api.anthropic.com",
  getApiKey: (headers) => headers.get("x-api-key"),
  isModelList: ({ method, url }) =>
    method === "GET" && url.pathname === "/v1/models",
  modelList: () =>
    Response.json({
      data: [
        {
          type: "model",
          id: "claude-haiku-5-5",
          display_name: "Claude Haiku 5.5",
        },
      ],
      has_more: true,
    }),
  rejectedKey: () =>
    Response.json(
      {
        type: "error",
        error: { type: "authentication_error", message: "invalid x-api-key" },
        request_id: "req_1",
      },
      { status: 401 },
    ),
  startEvents: () => [
    {
      type: "message_start",
      message: {
        id: "msg_1",
        type: "message",
        role: "assistant",
        model: "claude-haiku-5-5",
        content: [],
        stop_reason: null,
        usage: { input_tokens: 10, output_tokens: 1 },
      },
    },
    {
      type: "content_block_start",
      index: 0,
      content_block: { type: "text", text: "" },
    },
  ],
  textEvent: (text) => ({
    type: "content_block_delta",
    index: 0,
    delta: { type: "text_delta", text },
  }),
  endEvents: () => [
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: { stop_reason: "end_turn", stop_sequence: null },
      usage: { output_tokens: 10 },
    },
    { type: "message_stop" },
  ],
};

const DIALECTS = [GOOGLE, OPENAI, ANTHROPIC];

/** One server-sent event. OpenAI and Anthropic also name theirs by type. */
const toServerSentEvent = (event: object) => {
  const name = "type" in event ? `event: ${String(event.type)}\n` : "";

  return `${name}data: ${JSON.stringify(event)}\n\n`;
};

/** Says whether to hold the stream here; `sentText` is what went out. */
type HoldCondition = (sentText: string) => boolean;

export const createProviderStandIn = () => {
  const requests: ProviderRequest[] = [];
  let pieces = ["A real ", "Answer."];
  let shouldHold: HoldCondition | undefined;
  let resume: ((failure?: Error) => void) | undefined;
  let behaviour: (() => Promise<Response>) | undefined;

  const streamAnswer = (
    dialect: ProviderDialect,
    signal: AbortSignal | undefined,
  ): Response => {
    const encoder = new TextEncoder();
    const queue = [...pieces];
    let sentText = "";
    let isEnded = false;
    const send = (
      controller: ReadableStreamDefaultController<Uint8Array>,
      events: object[],
    ) =>
      controller.enqueue(
        encoder.encode(events.map(toServerSentEvent).join("")),
      );

    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        const opening = dialect.startEvents();

        if (opening.length > 0) {
          send(controller, opening);
        }
        // As `fetch` does: aborting breaks the body where it is.
        signal?.addEventListener("abort", () => {
          if (!isEnded) {
            isEnded = true;
            controller.error(signal.reason);
          }
          resume?.();
        });
      },
      async pull(controller) {
        if (shouldHold?.(sentText)) {
          shouldHold = undefined;
          await new Promise<void>((resolve, reject) => {
            resume = (failure) => (failure ? reject(failure) : resolve());
          });
        }
        if (isEnded) {
          return;
        }
        const piece = queue.shift();

        send(
          controller,
          piece === undefined
            ? dialect.endEvents()
            : [dialect.textEvent(piece)],
        );
        sentText += piece ?? "";
        if (piece === undefined) {
          isEnded = true;
          controller.close();
        }
      },
      cancel() {
        isEnded = true;
      },
    });

    return new Response(body, {
      headers: { "content-type": "text/event-stream" },
    });
  };

  const fetch = async (
    input: string | URL | Request,
    init?: RequestInit,
  ): Promise<Response> => {
    const request = new Request(input, init);
    const text = await request.text();
    const received: ProviderRequest = {
      url: new URL(request.url),
      method: request.method,
      headers: request.headers,
      body: text === "" ? undefined : JSON.parse(text),
      signal: init?.signal ?? undefined,
    };
    const dialect = DIALECTS.find(({ host }) => host === received.url.host);

    if (!dialect) {
      throw new Error(`No stand-in for ${received.url.host}`);
    }
    requests.push(received);
    received.signal?.throwIfAborted();

    if (behaviour) {
      return behaviour();
    }
    if (dialect.getApiKey(received.headers) !== GOOD_API_KEY) {
      return dialect.rejectedKey();
    }
    return dialect.isModelList(received)
      ? dialect.modelList()
      : streamAnswer(dialect, received.signal);
  };

  return {
    fetch,
    /** Every request so far, oldest first. */
    requests,
    /** The pieces the next Answers stream, in order. */
    answerWith: (...next: string[]) => {
      pieces = next;
    },
    /** Stops the next stream at a chosen point, until `release` or `fail`. */
    holdBefore: (condition: HoldCondition) => {
      shouldHold = condition;
    },
    release: () => resume?.(),
    /** The stream breaks where it is held, as when a connection drops. */
    fail: (failure: Error) => resume?.(failure),
    /** Whether the latest call was told to end early. */
    isCallAborted: () => requests.at(-1)?.signal?.aborted ?? false,
    /** Every later request gets this response, whatever its key. */
    respondWith: (status: number, body: unknown) => {
      behaviour = async () => Response.json(body, { status });
    },
    /** Later requests get no response until they're aborted. */
    hang: () => {
      behaviour = () => {
        const signal = requests.at(-1)?.signal;

        return new Promise((_, reject) => {
          signal?.addEventListener("abort", () => reject(signal.reason));
        });
      };
    },
    /** Later requests fail as when the Provider can't be reached. */
    goOffline: () => {
      behaviour = () =>
        Promise.reject(
          new TypeError("fetch failed", { cause: new Error("ENOTFOUND") }),
        );
    },
    /** Undoes `respondWith`, `hang` and `goOffline`. */
    recover: () => {
      behaviour = undefined;
    },
  };
};
