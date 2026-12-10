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
  /** The events a streamed Answer opens with, before anything it says. */
  startEvents: () => object[];
  /** The Reasoning, which comes before the text: how it opens, grows and ends. */
  reasoning: {
    startEvents: () => object[];
    pieceEvents: (text: string) => object[];
    endEvents: () => object[];
  };
  /** The events between the Reasoning, if any, and the first text. */
  textStartEvents: () => object[];
  /** One piece of the Answer's text. */
  textEvent: (text: string) => object;
  /** The events that say the Answer is complete. */
  endEvents: () => object[];
  /** The events that say the Answer hit the output limit instead. */
  cutOffEvents: () => object[];
  /** The events that say a safety filter ended the Answer, with no error. */
  blockedEvents: () => object[];
}

const googleCandidate = (
  text: string,
  finishReason?: string,
  isThought = false,
) => ({
  candidates: [
    {
      content: {
        parts: [{ text, ...(isThought ? { thought: true } : {}) }],
        role: "model",
      },
      index: 0,
      ...(finishReason ? { finishReason } : {}),
    },
  ],
});

const googleEnd = (finishReason: string) => [
  {
    ...googleCandidate("", finishReason),
    usageMetadata: {
      promptTokenCount: 10,
      candidatesTokenCount: 10,
      totalTokenCount: 20,
    },
  },
];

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
  reasoning: {
    startEvents: () => [],
    pieceEvents: (text) => [googleCandidate(text, undefined, true)],
    endEvents: () => [],
  },
  textStartEvents: () => [],
  textEvent: (text) => googleCandidate(text),
  endEvents: () => googleEnd("STOP"),
  cutOffEvents: () => googleEnd("MAX_TOKENS"),
  blockedEvents: () => googleEnd("SAFETY"),
};

const openaiMessageDone = {
  type: "response.output_item.done",
  output_index: 1,
  item: { type: "message", id: "msg_1" },
};

const openaiIncomplete = (reason: string) => [
  openaiMessageDone,
  {
    type: "response.incomplete",
    response: {
      incomplete_details: { reason },
      usage: { input_tokens: 10, output_tokens: 10 },
    },
  },
];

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
  ],
  // Without a summary, which Sahm doesn't ask for, a reasoning item has no text.
  reasoning: {
    startEvents: () => [
      {
        type: "response.output_item.added",
        output_index: 0,
        item: { type: "reasoning", id: "rs_1", encrypted_content: null },
      },
    ],
    pieceEvents: () => [],
    endEvents: () => [
      {
        type: "response.output_item.done",
        output_index: 0,
        item: {
          type: "reasoning",
          id: "rs_1",
          encrypted_content: null,
          summary: [],
        },
      },
    ],
  },
  textStartEvents: () => [
    {
      type: "response.output_item.added",
      output_index: 1,
      item: { type: "message", id: "msg_1" },
    },
  ],
  textEvent: (text) => ({
    type: "response.output_text.delta",
    item_id: "msg_1",
    output_index: 1,
    content_index: 0,
    delta: text,
  }),
  endEvents: () => [
    openaiMessageDone,
    {
      type: "response.completed",
      response: { usage: { input_tokens: 10, output_tokens: 10 } },
    },
  ],
  cutOffEvents: () => openaiIncomplete("max_output_tokens"),
  blockedEvents: () => openaiIncomplete("content_filter"),
};

const anthropicEnd = (stopReason: string) => [
  { type: "content_block_stop", index: 1 },
  {
    type: "message_delta",
    delta: { stop_reason: stopReason, stop_sequence: null },
    usage: { output_tokens: 10 },
  },
  { type: "message_stop" },
];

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
  ],
  reasoning: {
    startEvents: () => [
      {
        type: "content_block_start",
        index: 0,
        content_block: { type: "thinking", thinking: "", signature: "" },
      },
    ],
    pieceEvents: (text) => [
      {
        type: "content_block_delta",
        index: 0,
        delta: { type: "thinking_delta", thinking: text },
      },
    ],
    endEvents: () => [
      {
        type: "content_block_delta",
        index: 0,
        delta: { type: "signature_delta", signature: "sig" },
      },
      { type: "content_block_stop", index: 0 },
    ],
  },
  textStartEvents: () => [
    {
      type: "content_block_start",
      index: 1,
      content_block: { type: "text", text: "" },
    },
  ],
  textEvent: (text) => ({
    type: "content_block_delta",
    index: 1,
    delta: { type: "text_delta", text },
  }),
  endEvents: () => anthropicEnd("end_turn"),
  cutOffEvents: () => anthropicEnd("max_tokens"),
  blockedEvents: () => anthropicEnd("refusal"),
};

const DIALECTS = [GOOGLE, OPENAI, ANTHROPIC];

/** One server-sent event. OpenAI and Anthropic also name theirs by type. */
const toServerSentEvent = (event: object) => {
  const name = "type" in event ? `event: ${String(event.type)}\n` : "";

  return `${name}data: ${JSON.stringify(event)}\n\n`;
};

/**
 * Says whether to hold the stream here; `sentText` is the text that went out,
 * and `nextText` the piece about to, if it's text that comes next.
 */
type HoldCondition = (sentText: string, nextText?: string) => boolean;

/** Part of a streamed Answer, sent in one go. */
interface Step {
  events: object[];
  /** The Answer's text in these events, if they carry some. */
  text?: string;
}

/** A whole Answer, step by step: any Reasoning, then the text, then the end. */
const toSteps = (
  dialect: ProviderDialect,
  thoughts: string[],
  pieces: string[],
  endEvents: object[],
): Step[] => {
  const { reasoning } = dialect;
  const steps: Step[] = [
    { events: dialect.startEvents() },
    ...(thoughts.length > 0
      ? [
          { events: reasoning.startEvents() },
          ...thoughts.map((thought) => ({
            events: reasoning.pieceEvents(thought),
          })),
          { events: reasoning.endEvents() },
        ]
      : []),
    { events: dialect.textStartEvents() },
    ...pieces.map((text) => ({ events: [dialect.textEvent(text)], text })),
    { events: endEvents },
  ];

  return steps.filter(({ events }) => events.length > 0);
};

export const createProviderStandIn = () => {
  const requests: ProviderRequest[] = [];
  let pieces = ["A real ", "Answer."];
  let thoughts: string[] = [];
  let getEndEvents = (dialect: ProviderDialect) => dialect.endEvents();
  let onlyEvents: object[] | undefined;
  let shouldHold: HoldCondition | undefined;
  let resume: ((failure?: Error) => void) | undefined;
  let behaviour: (() => Promise<Response>) | undefined;

  const streamAnswer = (
    dialect: ProviderDialect,
    signal: AbortSignal | undefined,
  ): Response => {
    const encoder = new TextEncoder();
    const queue = onlyEvents
      ? [{ events: onlyEvents } satisfies Step as Step]
      : toSteps(dialect, thoughts, pieces, getEndEvents(dialect));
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
        if (shouldHold?.(sentText, queue[0]?.text)) {
          shouldHold = undefined;
          await new Promise<void>((resolve, reject) => {
            resume = (failure) => (failure ? reject(failure) : resolve());
          });
        }
        if (isEnded) {
          return;
        }
        const step = queue.shift();

        if (step) {
          send(controller, step.events);
          sentText += step.text ?? "";
        }
        if (queue.length === 0) {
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
    /** The Reasoning the next Answers stream first. OpenAI sends no words. */
    thinkWith: (...next: string[]) => {
      thoughts = next;
    },
    /** Whether the next Answers end at the output limit, not complete. */
    cutOff: (shouldCutOff = true) => {
      getEndEvents = (dialect) =>
        shouldCutOff ? dialect.cutOffEvents() : dialect.endEvents();
    },
    /** A safety filter ends the next Answers after their text, with no error. */
    block: () => {
      getEndEvents = (dialect) => dialect.blockedEvents();
    },
    /**
     * The next Answers end with these events after their text, such as the
     * Provider's error event. With none, the stream just closes.
     */
    endWith: (...events: object[]) => {
      getEndEvents = () => events;
    },
    /** The next streams are these events and nothing else. */
    streamOnly: (...events: object[]) => {
      onlyEvents = events;
    },
    /** Stops the next stream at a chosen point, until `release` or `fail`. */
    holdBefore: (condition: HoldCondition) => {
      shouldHold = condition;
    },
    release: () => resume?.(),
    /** Whether a stream is stopped at the point `holdBefore` chose. */
    isHeld: () => resume !== undefined,
    /** The stream breaks where it is held, as when a connection drops. */
    fail: (failure: Error) => resume?.(failure),
    /** Whether the latest call was told to end early. */
    isCallAborted: () => requests.at(-1)?.signal?.aborted ?? false,
    /** Every later request gets this response, whatever its key. */
    respondWith: (
      status: number,
      body: unknown,
      headers: Record<string, string> = {},
    ) => {
      behaviour = async () => Response.json(body, { status, headers });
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
    /** Undoes every way of failing set above: later Answers are complete. */
    recover: () => {
      behaviour = undefined;
      onlyEvents = undefined;
      getEndEvents = (dialect) => dialect.endEvents();
    },
  };
};
