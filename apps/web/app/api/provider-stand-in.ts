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
  /** One piece of a streamed Answer, as a server-sent event. */
  textEvent: (text: string) => unknown;
  /** The event that says the Answer is complete. */
  endEvent: () => unknown;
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
  textEvent: (text) => googleCandidate(text),
  endEvent: () => ({
    ...googleCandidate("", "STOP"),
    usageMetadata: {
      promptTokenCount: 10,
      candidatesTokenCount: 10,
      totalTokenCount: 20,
    },
  }),
};

const DIALECTS = [GOOGLE];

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
        const event =
          piece === undefined ? dialect.endEvent() : dialect.textEvent(piece);

        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(event)}\n\n`),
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
