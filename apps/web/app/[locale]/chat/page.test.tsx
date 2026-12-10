// @vitest-environment jsdom
/** The chat screen, with its requests answered by the real chat route. */
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ScriptedAnswer } from "@sahm/shared/demo";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";

/** The first and last words of the quadratic formula Scripted answer. */
const ANSWER_START = "The **quadratic formula** solves";
const ANSWER_END = "So the solutions are $x = 3$ and $x = -1$.";

const renderChat = async (
  locale = "en",
  options?: Parameters<typeof createChatTestServer>[0],
) => {
  const server = createChatTestServer(options);
  const fetch = vi.fn(server.fetch);
  vi.stubGlobal("fetch", fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, fetch, user: userEvent.setup() };
};

const getComposer = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" });
const getSendButton = () =>
  screen.getByRole<HTMLButtonElement>("button", { name: "Send" });
const getTexts = (name: string) =>
  screen
    .queryAllByRole("article", { name })
    .map((article) => article.textContent);
const getMessages = () => getTexts("You");
const getAnswers = () => getTexts("Answer");

const queryRegenerateButtons = () =>
  screen.queryAllByRole("button", { name: "Regenerate" });
const getRegenerateButton = () =>
  screen.getByRole("button", { name: "Regenerate" });

const queryCopyButtons = () =>
  screen.queryAllByRole("button", { name: "Copy" });
const getCopyButton = () => screen.getByRole("button", { name: "Copy" });

const waitForAnswers = (count: number) =>
  waitFor(() => {
    expect(getAnswers()).toHaveLength(count);
    expect(getAnswers().at(-1)).toContain(ANSWER_END);
  });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("chat screen", () => {
  it("shows a short welcome in an empty Conversation and hides it after sending", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((next) => next.type === "start");

    expect(
      screen.getByRole("heading", { name: "What would you like to know?" }),
    ).toBeDefined();

    await user.type(getComposer(), "Explain the quadratic formula");
    await user.click(getSendButton());

    expect(
      screen.queryByRole("heading", { name: "What would you like to know?" }),
    ).toBeNull();
  });

  it("shows a waiting state between sending and the first word", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((next) => next.type === "start");

    await user.type(getComposer(), "Explain the quadratic formula");
    await user.click(getSendButton());

    expect(screen.getByRole("status").textContent).toContain("Answering…");

    server.release();
    await waitForAnswers(1);

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows the Message at once and clears the composer", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((next) => next.type === "start");

    await user.type(getComposer(), "Explain the quadratic formula");
    await user.click(getSendButton());

    expect(getMessages()).toEqual(["Explain the quadratic formula"]);
    expect(getComposer().value).toBe("");
    expect(getAnswers()).toEqual([]);
  });

  it("shows the Answer piece by piece", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));

    await user.type(getComposer(), "Explain the quadratic formula");
    await user.click(getSendButton());

    await waitFor(() => expect(getAnswers()[0]).toContain("discriminant"));
    expect(getAnswers()[0]).toContain(ANSWER_START);
    expect(getAnswers()[0]).not.toContain(ANSWER_END);

    server.release();

    await waitForAnswers(1);
  });

  it("keeps line breaks in Messages and Answers", async () => {
    const { user } = await renderChat();

    await user.type(
      getComposer(),
      "First line{Shift>}{Enter}{/Shift}Second line",
    );
    await user.click(getSendButton());

    expect(getMessages()).toEqual(["First line\nSecond line"]);
    await waitForAnswers(1);
    expect(getAnswers()[0]).toContain(
      "$$\nx = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}\n$$",
    );
  });

  it.each(["", "   ", "{Shift>}{Enter}{Enter}{/Shift}"])(
    "doesn't send the blank message %j",
    async (blank) => {
      const { fetch, user } = await renderChat();

      if (blank) {
        await user.type(getComposer(), blank);
      }
      await user.click(getSendButton());

      expect(getMessages()).toEqual([]);
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it("sends several Messages in one Conversation", async () => {
    const { user } = await renderChat();

    await user.type(getComposer(), "First question");
    await user.click(getSendButton());
    await waitForAnswers(1);

    await user.type(getComposer(), "Second question");
    await user.click(getSendButton());
    await waitForAnswers(2);

    expect(getMessages()).toEqual(["First question", "Second question"]);
  });

  it("keeps the next message in the composer while an Answer streams", async () => {
    const { server, fetch, user } = await renderChat();
    server.holdBefore((_, sentText) => sentText.length > 0);

    await user.type(getComposer(), "First question");
    await user.click(getSendButton());
    await waitFor(() => expect(getAnswers()).toHaveLength(1));

    await user.type(getComposer(), "Second question{Enter}");

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(getComposer().value).toBe("Second question");

    server.release();
    await waitForAnswers(1);
    expect(getComposer().value).toBe("Second question");

    await user.type(getComposer(), "{Enter}");

    await waitForAnswers(2);
    expect(getMessages()).toEqual(["First question", "Second question"]);
  });

  it("sends on Enter and adds a line on Shift+Enter", async () => {
    const { fetch, user } = await renderChat();

    await user.type(getComposer(), "First line{Shift>}{Enter}{/Shift}Second");
    expect(fetch).not.toHaveBeenCalled();
    expect(getComposer().value).toBe("First line\nSecond");

    await user.keyboard("{Enter}");

    expect(getMessages()).toEqual(["First line\nSecond"]);
    expect(getComposer().value).toBe("");
    await waitForAnswers(1);
  });

  it("ignores Enter during input method composition", async () => {
    const { fetch, user } = await renderChat();
    const composer = getComposer();

    await user.type(composer, "مرحبا");
    fireEvent.compositionStart(composer);
    const enterEvent = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    composer.dispatchEvent(enterEvent);

    expect(fetch).not.toHaveBeenCalled();
    expect(getMessages()).toEqual([]);
    expect(composer.value).toBe("مرحبا");
    expect(enterEvent.defaultPrevented).toBe(false);

    fireEvent.compositionEnd(composer);
    await user.keyboard("{Enter}");

    expect(getMessages()).toEqual(["مرحبا"]);
    await waitForAnswers(1);
  });
});

describe("stopping an Answer", () => {
  it("keeps the text that arrived and ends the server's replay", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));

    await user.type(getComposer(), "Explain the quadratic formula");
    await user.click(getSendButton());
    await waitFor(() => expect(getAnswers()[0]).toContain("discriminant"));
    expect(screen.queryByRole("button", { name: "Send" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Stop" }));

    await waitFor(() => expect(getSendButton()).toBeDefined());
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
    expect(getAnswers()[0]).toContain(ANSWER_START);
    expect(getAnswers()[0]).toContain("discriminant");
    expect(getAnswers()[0]).not.toContain(ANSWER_END);
    expect(server.isReplayStopped()).toBe(true);
  });

  it("works by keyboard, keeps the typed text and returns focus to the composer", async () => {
    const { server, fetch, user } = await renderChat();
    server.holdBefore((_, sentText) => sentText.length > 0);

    await user.type(getComposer(), "First question{Enter}");
    await waitFor(() => expect(getAnswers()).toHaveLength(1));
    await user.type(getComposer(), "Second question");

    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Stop" }),
    );
    await user.keyboard("{Enter}");

    await waitFor(() => expect(getSendButton()).toBeDefined());
    expect(document.activeElement).toBe(getComposer());
    expect(getComposer().value).toBe("Second question");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("regenerating an Answer", () => {
  it("replaces a stopped Answer without repeating the Message", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));

    await user.type(getComposer(), "Explain the quadratic formula{Enter}");
    await waitFor(() => expect(getAnswers()[0]).toContain("discriminant"));
    await user.click(screen.getByRole("button", { name: "Stop" }));
    await waitFor(() => expect(getRegenerateButton()).toBeDefined());

    await user.click(getRegenerateButton());

    await waitForAnswers(1);
    expect(getMessages()).toEqual(["Explain the quadratic formula"]);
  });

  it("takes the old Answer away while the new one is on its way", async () => {
    const { server, user } = await renderChat();

    await user.type(getComposer(), "Explain the quadratic formula{Enter}");
    await waitForAnswers(1);
    server.holdBefore((next) => next.type === "start");

    await user.click(getRegenerateButton());

    await waitFor(() => expect(getAnswers()).toEqual([]));
    expect(screen.getByRole("status").textContent).toContain("Answering…");
    expect(queryRegenerateButtons()).toEqual([]);

    server.release();
    await waitForAnswers(1);
    expect(getMessages()).toEqual(["Explain the quadratic formula"]);
  });

  it.each([
    ["the stream starts", "start"],
    ["the first word", "text-delta"],
  ])(
    "is offered after stopping before %s, with the Message kept",
    async (_, chunkType) => {
      const { server, user } = await renderChat();
      server.holdBefore((next) => next.type === chunkType);

      await user.type(getComposer(), "Explain the quadratic formula{Enter}");
      await user.click(screen.getByRole("button", { name: "Stop" }));

      await waitFor(() => expect(getRegenerateButton()).toBeDefined());
      expect(getMessages()).toEqual(["Explain the quadratic formula"]);
      expect(getAnswers()).toEqual([]);
      expect(screen.queryByRole("status")).toBeNull();

      await user.click(getRegenerateButton());

      await waitForAnswers(1);
      expect(getMessages()).toEqual(["Explain the quadratic formula"]);
    },
  );

  it("is offered on the latest Answer only", async () => {
    const { user } = await renderChat();

    await user.type(getComposer(), "First question{Enter}");
    await waitForAnswers(1);
    await user.type(getComposer(), "Second question{Enter}");
    await waitForAnswers(2);

    expect(queryRegenerateButtons()).toHaveLength(1);
    const latestAnswer = screen.getAllByRole("article", { name: "Answer" })[1];
    expect(latestAnswer?.compareDocumentPosition(getRegenerateButton())).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );

    await user.click(getRegenerateButton());
    await waitForAnswers(2);
    expect(getMessages()).toEqual(["First question", "Second question"]);
  });

  it("is hidden while the Answer streams", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));

    await user.type(getComposer(), "Explain the quadratic formula{Enter}");
    await waitFor(() => expect(getAnswers()[0]).toContain("discriminant"));

    expect(queryRegenerateButtons()).toEqual([]);

    server.release();
    await waitForAnswers(1);
    await waitFor(() => expect(queryRegenerateButtons()).toHaveLength(1));
  });

  it("works by keyboard and returns focus to the composer", async () => {
    const { user } = await renderChat();

    await user.type(getComposer(), "Explain the quadratic formula{Enter}");
    await waitForAnswers(1);
    await waitFor(() => expect(getRegenerateButton()).toBeDefined());

    getRegenerateButton().focus();
    await user.keyboard("{Enter}");

    expect(document.activeElement).toBe(getComposer());
    await waitForAnswers(1);
    expect(getMessages()).toEqual(["Explain the quadratic formula"]);
  });
});

/** An Answer with text on both sides of a Tool call that found a Source. */
const SEARCHED_ANSWER: ScriptedAnswer = {
  id: "searched",
  language: "en",
  prompt: "Search the web",
  keywords: ["search"],
  steps: [
    { type: "text", text: "Let me look that up." },
    {
      type: "tool-call",
      toolName: "webSearch",
      input: { query: "streaming" },
      result: {
        sources: [
          {
            title: "A page about streaming",
            url: "https://example.com/streaming",
            snippet: "How streaming works.",
          },
        ],
      },
    },
    { type: "text", text: "It arrives in pieces [1].\nOne at a time." },
  ],
};

describe("copying an Answer", () => {
  it("copies only the Answer's text and shows that it worked", async () => {
    const { user } = await renderChat("en", {
      chooseAnswer: () => SEARCHED_ANSWER,
    });

    await user.type(getComposer(), "Search the web{Enter}");
    await waitFor(() => expect(getCopyButton()).toBeDefined());
    await waitFor(() => expect(getSendButton()).toBeDefined());

    await user.click(getCopyButton());

    expect(await navigator.clipboard.readText()).toBe(
      "Let me look that up.\n\nIt arrives in pieces [1].\nOne at a time.",
    );
    expect(screen.getByRole("button", { name: "Copied" }).textContent).toBe(
      "Copied",
    );
  });

  it("goes back to offering Copy after a moment", async () => {
    const { user } = await renderChat();
    await user.type(getComposer(), "Explain the quadratic formula{Enter}");
    await waitForAnswers(1);
    await waitFor(() => expect(getCopyButton()).toBeDefined());
    vi.useFakeTimers();

    await act(async () => {
      fireEvent.click(getCopyButton());
    });
    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();

    await act(() => vi.advanceTimersByTimeAsync(2000));

    expect(getCopyButton()).toBeDefined();
    expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
  });

  it("doesn't claim to have copied when the clipboard refuses", async () => {
    const { user } = await renderChat();
    await user.type(getComposer(), "Explain the quadratic formula{Enter}");
    await waitForAnswers(1);
    await waitFor(() => expect(getCopyButton()).toBeDefined());
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockRejectedValue(new Error("Not allowed"));

    await user.click(getCopyButton());

    expect(writeText).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
  });

  it("is offered on every finished Answer, and hidden on one that streams", async () => {
    const { server, user } = await renderChat();

    await user.type(getComposer(), "First question{Enter}");
    await waitForAnswers(1);
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));
    await user.type(getComposer(), "Second question{Enter}");
    await waitFor(() => expect(getAnswers()[1]).toContain("discriminant"));

    expect(queryCopyButtons()).toHaveLength(1);

    server.release();
    await waitFor(() => expect(queryCopyButtons()).toHaveLength(2));
  });

  it("copies what arrived of a stopped Answer, by keyboard", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));

    await user.type(getComposer(), "Explain the quadratic formula{Enter}");
    await waitFor(() => expect(getAnswers()[0]).toContain("discriminant"));
    await user.click(screen.getByRole("button", { name: "Stop" }));
    await waitFor(() => expect(getCopyButton()).toBeDefined());

    getCopyButton().focus();
    await user.keyboard(" ");

    expect(await navigator.clipboard.readText()).toBe(getAnswers()[0]);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Copied" }),
    );
  });

  it("isn't offered when stopping left no text to copy", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((next) => next.type === "text-delta");

    await user.type(getComposer(), "Explain the quadratic formula{Enter}");
    await user.click(screen.getByRole("button", { name: "Stop" }));
    await waitFor(() => expect(getRegenerateButton()).toBeDefined());

    expect(queryCopyButtons()).toEqual([]);
  });
});

describe("chat screen in Arabic", () => {
  it("shows Arabic welcome and waiting copy before the Answer arrives", async () => {
    const { server, user } = await renderChat("ar");
    server.holdBefore((next) => next.type === "start");

    expect(
      screen.getByRole("heading", { name: "ما الذي تود معرفته؟" }),
    ).toBeDefined();

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      "اشرح المعادلة التربيعية",
    );
    await user.click(screen.getByRole("button", { name: "إرسال" }));

    expect(screen.getByRole("status").textContent).toContain(
      "جارٍ كتابة الإجابة…",
    );

    server.release();
    await waitFor(() => expect(getTexts("الإجابة")[0]).toContain(ANSWER_END));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("streams the Scripted answer, with the controls in Arabic", async () => {
    const { user } = await renderChat("ar");

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      "اشرح المعادلة التربيعية",
    );
    await user.click(screen.getByRole("button", { name: "إرسال" }));

    expect(getTexts("أنت")).toEqual(["اشرح المعادلة التربيعية"]);
    await waitFor(() => expect(getTexts("الإجابة")[0]).toContain(ANSWER_END));
  });

  it("names Stop, Regenerate and Copy in Arabic", async () => {
    const { server, user } = await renderChat("ar");
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      "اشرح المعادلة التربيعية{Enter}",
    );
    await waitFor(() =>
      expect(getTexts("الإجابة")[0]).toContain("discriminant"),
    );
    await user.click(screen.getByRole("button", { name: "إيقاف" }));

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "إعادة التوليد" }),
      ).toBeDefined(),
    );
    await user.click(screen.getByRole("button", { name: "نسخ" }));

    expect(screen.getByRole("button", { name: "تم النسخ" })).toBeDefined();
  });

  it("gives each Message its own direction and mirrors the directional send icon in RTL", async () => {
    const { user } = await renderChat("ar");

    const sendButton = screen.getByRole("button", { name: "إرسال" });
    const sendIcon = sendButton.querySelector("svg");
    expect(sendIcon).not.toBeNull();
    expect(sendIcon?.getAttribute("class")).toContain("rtl:-scale-x-100");

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      "اشرح المعادلة التربيعية",
    );
    await user.click(sendButton);

    await waitFor(() => expect(getTexts("الإجابة")[0]).toContain(ANSWER_END));

    const userArticle = screen.getByRole("article", { name: "أنت" });
    const answerArticle = screen.getByRole("article", { name: "الإجابة" });
    expect(userArticle.getAttribute("dir")).toBe("auto");
    expect(answerArticle.getAttribute("dir")).toBe("auto");
  });
});
