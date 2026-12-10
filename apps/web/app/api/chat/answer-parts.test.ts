/** What a Live mode Answer carries besides its text, for each Provider. */
import { describe, expect, it } from "vitest";

import {
  buildLiveRequest,
  createChatTestServer,
  readChunks,
} from "./chat-test-server";

const PROVIDERS = [
  { name: "Google", provider: "google", model: "gemini-3.5-flash-lite" },
  { name: "OpenAI", provider: "openai", model: "gpt-6-luna" },
  { name: "Anthropic", provider: "anthropic", model: "claude-haiku-5-5" },
];

/** The metadata the stream gives the Answer, all of it merged. */
const readMetadata = async (response: Response) =>
  Object.assign(
    {},
    ...(await readChunks(response)).map((chunk) =>
      "messageMetadata" in chunk ? chunk.messageMetadata : {},
    ),
  ) as unknown;

describe.each(PROVIDERS)("an Answer from $name", ({ provider, model }) => {
  const request = () => buildLiveRequest({ provider, model });

  it("is marked cut off when it hits the output limit", async () => {
    const server = createChatTestServer();
    server.provider.cutOff();

    const response = await server.handle(request());

    expect(await readMetadata(response)).toEqual({ isCutOff: true });
  });

  it("isn't marked when it's complete", async () => {
    const server = createChatTestServer();

    const response = await server.handle(request());

    expect(await readMetadata(response)).toEqual({});
  });
});

describe.each([PROVIDERS[0]!, PROVIDERS[2]!])(
  "Reasoning from $name",
  ({ provider, model }) => {
    it("streams before the Answer's text", async () => {
      const server = createChatTestServer();
      server.provider.thinkWith("Thinking ", "it over.");

      const chunks = await readChunks(
        await server.handle(buildLiveRequest({ provider, model })),
      );
      const deltas = chunks.flatMap((chunk) =>
        chunk.type === "reasoning-delta" || chunk.type === "text-delta"
          ? [[chunk.type, chunk.delta]]
          : [],
      );

      expect(deltas.filter(([, delta]) => delta !== "")).toEqual([
        ["reasoning-delta", "Thinking "],
        ["reasoning-delta", "it over."],
        ["text-delta", "A real "],
        ["text-delta", "Answer."],
      ]);
    });
  },
);

describe("asking for Reasoning", () => {
  const ask = async (provider: string, model: string) => {
    const server = createChatTestServer();

    await readChunks(
      await server.handle(buildLiveRequest({ provider, model })),
    );
    return server.provider.requests[0]?.body;
  };

  it("asks Google for summaries of it, with the chosen Effort", async () => {
    const body = await ask("google", "gemini-3.5-flash-lite");

    expect(body).toHaveProperty("generationConfig.thinkingConfig", {
      thinkingLevel: "medium",
      includeThoughts: true,
    });
  });

  it("asks Anthropic for summaries of it", async () => {
    const body = await ask("anthropic", "claude-haiku-5-5");

    expect(body).toHaveProperty("thinking.display", "summarized");
  });

  it("doesn't ask OpenAI, which tells only verified organizations", async () => {
    const body = await ask("openai", "gpt-6-luna");

    expect(body).toHaveProperty("reasoning", { effort: "medium" });
  });
});
