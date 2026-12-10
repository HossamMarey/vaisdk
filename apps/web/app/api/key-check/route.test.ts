import { inspect } from "node:util";

import { afterEach, describe, expect, it, vi } from "vitest";

import { providerAdapters } from "@/common/services/provider-adapters.service";
import { createKeyCheckHandler } from "@/modules/ai-settings";

import { createProviderStandIn, GOOD_API_KEY } from "../provider-stand-in";

const buildKeyCheck = (
  body: unknown = { provider: "google" },
  {
    apiKey = GOOD_API_KEY,
    signal,
  }: { apiKey?: string | null; signal?: AbortSignal } = {},
) =>
  new Request("http://localhost/api/key-check", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(apiKey === null ? {} : { "x-sahm-api-key": apiKey }),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
    ...(signal ? { signal } : {}),
  });

const startServer = () => {
  const provider = createProviderStandIn();

  return {
    provider,
    check: createKeyCheckHandler({
      adapters: providerAdapters,
      providerFetch: provider.fetch,
    }),
  };
};

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("POST /api/key-check", () => {
  it("accepts a good key, asking Google only for its list of Models", async () => {
    const { provider, check } = startServer();

    const response = await check(buildKeyCheck());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ isValid: true });
    const [asked, ...others] = provider.requests;
    expect(others).toEqual([]);
    expect(asked?.method).toBe("GET");
    expect(asked?.url.pathname).toBe("/v1beta/models");
    expect(asked?.headers.get("x-goog-api-key")).toBe(GOOD_API_KEY);
    expect(asked?.url.href).not.toContain(GOOD_API_KEY);
  });

  it("answers a key Google rejects with invalid_key", async () => {
    const { check } = startServer();

    const response = await check(
      buildKeyCheck(undefined, { apiKey: "a-wrong-key" }),
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "invalid_key" });
  });

  it.each([
    [401, "invalid_key"],
    [403, "invalid_key"],
    [500, "provider_unavailable"],
    [503, "provider_unavailable"],
    [418, "unknown"],
  ])("answers Google's %i with %s", async (status, error) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { provider, check } = startServer();
    provider.respondWith(status, { error: { code: status, message: "No" } });

    const response = await check(buildKeyCheck());

    expect(await response.json()).toMatchObject({ error });
  });

  it("answers provider_unavailable when Google can't be reached", async () => {
    const { provider, check } = startServer();
    provider.goOffline();

    const response = await check(buildKeyCheck());

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "provider_unavailable" });
  });

  it("gives up on Google after ten seconds", async () => {
    vi.useFakeTimers();
    const { provider, check } = startServer();
    provider.hang();
    let response: Response | undefined;

    void check(buildKeyCheck()).then((answer) => {
      response = answer;
    });
    await vi.advanceTimersByTimeAsync(9_999);
    expect(response).toBeUndefined();

    await vi.advanceTimersByTimeAsync(1);

    expect(await response?.json()).toEqual({ error: "provider_unavailable" });
    expect(provider.isCallAborted()).toBe(true);
  });

  it("leaves no timer behind once Google has answered", async () => {
    vi.useFakeTimers();
    const { check } = startServer();

    await check(buildKeyCheck());

    expect(vi.getTimerCount()).toBe(0);
  });

  it("stops asking Google when the visitor cancels", async () => {
    const { provider, check } = startServer();
    provider.hang();
    const cancel = new AbortController();

    const response = check(buildKeyCheck(undefined, { signal: cancel.signal }));
    await vi.waitFor(() => expect(provider.requests).toHaveLength(1));
    cancel.abort();

    await response;
    expect(provider.isCallAborted()).toBe(true);
  });

  it.each([
    ["a body that isn't JSON", "{", 400, "invalid_request"],
    ["no Provider", {}, 400, "invalid_request"],
    ["an unknown Provider", { provider: "acme" }, 400, "unknown_provider"],
  ])("turns down %s, calling nobody", async (_, body, status, error) => {
    const { provider, check } = startServer();

    const response = await check(buildKeyCheck(body));

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error });
    expect(provider.requests).toEqual([]);
  });

  it.each([
    ["no key", null],
    ["a blank key", "  "],
  ])("answers %s with invalid_key, calling nobody", async (_, apiKey) => {
    vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", GOOD_API_KEY);
    const { provider, check } = startServer();

    const response = await check(buildKeyCheck(undefined, { apiKey }));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "invalid_key" });
    expect(provider.requests).toEqual([]);
  });

  it.each([400, 401, 500])(
    "never puts the key in a response or a log, even when Google's %i quotes it",
    async (status) => {
      const fakeKey = "fake-key-do-not-leak-7f3a9c";
      const spies = (["log", "info", "warn", "error", "debug"] as const).map(
        (method) => vi.spyOn(console, method).mockImplementation(() => {}),
      );
      const { provider, check } = startServer();
      provider.respondWith(status, {
        error: { code: status, message: `Bad key ${fakeKey}`, details: [] },
      });

      const response = await check(
        buildKeyCheck(undefined, { apiKey: fakeKey }),
      );

      expect(await response.text()).not.toContain(fakeKey);
      expect(JSON.stringify([...response.headers])).not.toContain(fakeKey);
      expect(inspect(spies.flatMap((spy) => spy.mock.calls))).not.toContain(
        fakeKey,
      );
      expect(provider.requests[0]?.url.href).not.toContain(fakeKey);
    },
  );
});

const OTHER_PROVIDERS = [
  {
    name: "OpenAI",
    provider: "openai",
    url: "https://api.openai.com/v1/models",
    keyHeader: ["authorization", `Bearer ${GOOD_API_KEY}`] as const,
  },
  {
    name: "Anthropic",
    provider: "anthropic",
    url: "https://api.anthropic.com/v1/models",
    keyHeader: ["x-api-key", GOOD_API_KEY] as const,
  },
];

describe.each(OTHER_PROVIDERS)(
  "POST /api/key-check for $name",
  ({ provider: id, url, keyHeader }) => {
    it("accepts a good key, asking only for the list of Models", async () => {
      const { provider, check } = startServer();

      const response = await check(buildKeyCheck({ provider: id }));

      expect(await response.json()).toEqual({ isValid: true });
      const [asked, ...others] = provider.requests;
      expect(others).toEqual([]);
      expect(asked?.method).toBe("GET");
      expect(asked?.url.href.split("?")[0]).toBe(url);
      expect(asked?.headers.get(keyHeader[0])).toBe(keyHeader[1]);
      expect(asked?.url.href).not.toContain(GOOD_API_KEY);
    });

    it("answers a key the Provider rejects with invalid_key", async () => {
      const { check } = startServer();

      const response = await check(
        buildKeyCheck({ provider: id }, { apiKey: "a-wrong-key" }),
      );

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: "invalid_key" });
    });

    it.each([
      [401, "invalid_key"],
      [403, "invalid_key"],
      [500, "provider_unavailable"],
      // Anthropic's "overloaded".
      [529, "provider_unavailable"],
      [418, "unknown"],
    ])(
      "answers its %i with %s, never repeating the key it quotes",
      async (status, error) => {
        const fakeKey = "fake-key-do-not-leak-7f3a9c";
        const spies = (["log", "info", "warn", "error", "debug"] as const).map(
          (method) => vi.spyOn(console, method).mockImplementation(() => {}),
        );
        const { provider, check } = startServer();
        provider.respondWith(status, {
          error: { message: `Bad key ${fakeKey}` },
        });

        const response = await check(
          buildKeyCheck({ provider: id }, { apiKey: fakeKey }),
        );

        expect(JSON.stringify([...response.headers])).not.toContain(fakeKey);
        expect(await response.json()).toMatchObject({ error });
        expect(inspect(spies.flatMap((spy) => spy.mock.calls))).not.toContain(
          fakeKey,
        );
        expect(provider.requests[0]?.url.href).not.toContain(fakeKey);
      },
    );

    it("stops asking when the visitor cancels", async () => {
      const { provider, check } = startServer();
      provider.hang();
      const cancel = new AbortController();

      const response = check(
        buildKeyCheck({ provider: id }, { signal: cancel.signal }),
      );
      await vi.waitFor(() => expect(provider.requests).toHaveLength(1));
      cancel.abort();

      await response;
      expect(provider.isCallAborted()).toBe(true);
    });
  },
);

describe("why a key check fails", () => {
  it.each([
    [
      "Google's used-up credit",
      "google",
      402,
      { error: { code: 402, status: "RESOURCE_EXHAUSTED" } },
      "insufficient_quota",
    ],
    [
      "OpenAI's used-up credit, a 429",
      "openai",
      429,
      { error: { code: "credit_balance_exhausted" } },
      "insufficient_quota",
    ],
    [
      "Anthropic's used-up credit, a 400",
      "anthropic",
      400,
      {
        type: "error",
        error: {
          type: "invalid_request_error",
          message: "Your credit balance is too low.",
        },
      },
      "insufficient_quota",
    ],
  ])(
    "gives the same Error code as the chat for %s",
    async (_, id, status, body, error) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { provider, check } = startServer();
      provider.respondWith(status, body);

      const response = await check(buildKeyCheck({ provider: id }));

      expect(await response.json()).toEqual({ error });
    },
  );

  it("says how long to wait when rate limited", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { provider, check } = startServer();
    provider.respondWith(429, {}, { "retry-after": "30" });

    const response = await check(buildKeyCheck());

    expect(await response.json()).toEqual({
      error: "rate_limited",
      retryAfter: 30,
    });
  });

  it("logs an unknown failure's ID with its code and status only", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { provider, check } = startServer();
    provider.respondWith(418, { error: { message: "No" } });

    const response = await check(buildKeyCheck());
    const body = (await response.json()) as { errorId: string };

    expect(body).toEqual({
      error: "unknown",
      errorId: expect.stringMatching(/^[0-9a-f]{8}$/),
    });
    expect(log.mock.calls).toEqual([
      ["The call to the Provider failed:", "unknown", 418, body.errorId],
    ]);
  });
});
