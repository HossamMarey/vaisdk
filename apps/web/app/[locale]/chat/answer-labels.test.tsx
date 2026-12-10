// @vitest-environment jsdom
/** The labels on an Answer that ended early, with the real routes behind it. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings, saveLiveSettings } from "./saved-settings";

type User = ReturnType<typeof userEvent.setup>;
type Chat = Awaited<ReturnType<typeof openChat>>;

const openChat = async (locale = "en") => {
  const server = createChatTestServer();
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, user: userEvent.setup() };
};

const ask = (user: User, text = "Explain the quadratic formula") =>
  user.type(screen.getByRole("textbox", { name: "Message" }), `${text}{Enter}`);
const getAnswers = () =>
  screen
    .queryAllByRole("article", { name: "Answer" })
    .map((article) => article.textContent);
const stop = (user: User) =>
  user.click(screen.getByRole("button", { name: "Stop" }));
const findRegenerateButton = () =>
  screen.findByRole("button", { name: "Regenerate" });

// Demo mode, unless a test saves a key.
beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

/** Each mode, with an Answer held after its first text. */
const MODES = [
  {
    mode: "Demo mode",
    start: async ({ server, user }: Chat) => {
      server.holdBefore((_, sentText) => sentText.includes("discriminant"));
      await ask(user);
      await waitFor(() => expect(getAnswers()[0]).toContain("discriminant"));
    },
  },
  {
    mode: "Live mode",
    start: async ({ server, user }: Chat) => {
      server.provider.answerWith("The discriminant ", "decides.");
      server.provider.holdBefore((sentText) => sentText !== "");
      await ask(user);
      await waitFor(() => expect(getAnswers()[0]).toContain("discriminant"));
    },
  },
];

describe.each(MODES)("a stopped Answer in $mode", ({ mode, start }) => {
  const openAndStart = async () => {
    if (mode === "Live mode") {
      saveLiveSettings();
    }
    const chat = await openChat();
    await start(chat);
    return chat;
  };

  it("is labelled Stopped, with Regenerate and no error", async () => {
    const { user } = await openAndStart();
    expect(screen.queryByText("Stopped")).toBeNull();

    await stop(user);

    expect(await screen.findByText("Stopped")).toBeDefined();
    expect(await findRegenerateButton()).toBeDefined();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("is copied without the label", async () => {
    const { user } = await openAndStart();
    await stop(user);
    await screen.findByText("Stopped");

    await user.click(screen.getByRole("button", { name: "Copy" }));

    const copied = await navigator.clipboard.readText();
    expect(copied).toContain("discriminant");
    expect(copied).not.toContain("Stopped");
  });

  it("loses the label when regenerated", async () => {
    const { server, user } = await openAndStart();
    await stop(user);
    await screen.findByText("Stopped");
    server.release();

    await user.click(await findRegenerateButton());

    await findRegenerateButton();
    expect(getAnswers()).toHaveLength(1);
    expect(screen.queryByText("Stopped")).toBeNull();
  });
});

describe("the Stopped label", () => {
  it.each([
    ["the stream starts", "start"],
    ["the first word", "text-delta"],
  ])("shows when Stop comes before %s", async (_, chunkType) => {
    const { server, user } = await openChat();
    server.holdBefore((next) => next.type === chunkType);

    await ask(user);
    await stop(user);

    expect(await screen.findByText("Stopped")).toBeDefined();
    expect(getAnswers()).toEqual([]);

    await user.click(await findRegenerateButton());

    await findRegenerateButton();
    expect(getAnswers()).toHaveLength(1);
    expect(screen.queryByText("Stopped")).toBeNull();
  });

  it("shows when Stop comes while the Model is still thinking", async () => {
    saveLiveSettings();
    const { server, user } = await openChat();
    server.provider.thinkWith("Let me think.");
    server.provider.holdBefore((_, nextText) => nextText !== undefined);
    await ask(user);
    await screen.findByRole("button", { name: "Thinking…" });

    await stop(user);

    expect(await screen.findByText("Stopped")).toBeDefined();
    expect(await findRegenerateButton()).toBeDefined();
    // The Reasoning stays, no longer busy, with nothing to copy.
    const thinking = screen.getByRole("button", { name: "Thinking…" });
    expect(thinking.closest("[aria-busy='true']")).toBeNull();
    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
  });

  it("stays on its Answer as the Conversation goes on", async () => {
    const { server, user } = await openChat();
    server.holdBefore((next) => next.type === "text-delta");
    await ask(user);
    await stop(user);
    await screen.findByText("Stopped");

    await ask(user, "And the quadratic formula again");
    await findRegenerateButton();

    expect(screen.getAllByText("Stopped")).toHaveLength(1);
    expect(
      screen
        .getByText("Stopped")
        .compareDocumentPosition(
          screen.getByText("And the quadratic formula again"),
        ),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("isn't on an Answer that finished", async () => {
    const { user } = await openChat();

    await ask(user);
    await findRegenerateButton();

    expect(screen.queryByText("Stopped")).toBeNull();
  });

  it("is in Arabic in the Arabic UI, even on an English Answer", async () => {
    const { server, user } = await openChat("ar");
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));
    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      "quadratic{Enter}",
    );
    await screen.findByText(/discriminant/);

    await user.click(screen.getByRole("button", { name: "إيقاف" }));

    expect(await screen.findByText("تم الإيقاف")).toBeDefined();
  });
});

const CUT_OFF = "Cut off at the length limit";

describe.each([
  ["Google", "google", "gemini-3.5-flash-lite"],
  ["OpenAI", "openai", "gpt-6-luna"],
  ["Anthropic", "anthropic", "claude-haiku-5-5"],
])("an Answer from %s that hits the output limit", (_, provider, model) => {
  const getCutOffAnswer = async () => {
    saveLiveSettings(provider, model);
    const chat = await openChat();
    chat.server.provider.answerWith("The capital is");
    chat.server.provider.cutOff();
    await ask(chat.user);
    await findRegenerateButton();
    return chat;
  };

  it("is labelled cut off, and isn't an error", async () => {
    await getCutOffAnswer();

    expect(screen.getByText(CUT_OFF)).toBeDefined();
    expect(getAnswers()).toEqual(["The capital is"]);
    expect(screen.queryByText("Stopped")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("is copied without the label", async () => {
    const { user } = await getCutOffAnswer();

    await user.click(screen.getByRole("button", { name: "Copy" }));

    expect(await navigator.clipboard.readText()).toBe("The capital is");
  });

  it("loses the label when regenerated to the end", async () => {
    const { server, user } = await getCutOffAnswer();
    server.provider.cutOff(false);
    server.provider.answerWith("The capital is Cairo.");

    await user.click(await findRegenerateButton());

    await waitFor(() =>
      expect(getAnswers()).toEqual(["The capital is Cairo."]),
    );
    await findRegenerateButton();
    expect(screen.queryByText(CUT_OFF)).toBeNull();
  });

  // All of the limit can go on thinking.
  it("says so even when no text arrived, and offers Regenerate", async () => {
    saveLiveSettings(provider, model);
    const { server, user } = await openChat();
    server.provider.thinkWith("Let me think.");
    server.provider.answerWith();
    server.provider.cutOff();

    await ask(user);

    expect(await screen.findByText(CUT_OFF)).toBeDefined();
    expect(await findRegenerateButton()).toBeDefined();
    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("the cut off label", () => {
  it("is in Arabic in the Arabic UI", async () => {
    saveLiveSettings();
    const { server, user } = await openChat("ar");
    server.provider.cutOff();

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      "What is the capital of Egypt?{Enter}",
    );

    expect(
      await screen.findByText("انقطعت الإجابة عند الحد الأقصى للطول"),
    ).toBeDefined();
  });
});
