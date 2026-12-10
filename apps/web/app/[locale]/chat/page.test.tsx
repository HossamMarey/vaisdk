// @vitest-environment jsdom
/** The chat screen, with its requests answered by the real chat route. */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ScriptedAnswer } from "@sahm/shared/demo";

import type { ChatHandlerOptions } from "@/modules/chat";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";

/** The first and last words of the quadratic formula Scripted answer. */
const ANSWER_START = "The **quadratic formula** solves";
const ANSWER_END = "So the solutions are $x = 3$ and $x = -1$.";
const REACT_19_PROMPT = "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر";
/** The last words of the Arabic Scripted answer about reversing text. */
const ARABIC_ANSWER_END = "[توثيق MDN]";

const renderChat = async (
  locale = "en",
  options: Omit<ChatHandlerOptions, "pace"> = {},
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

const waitForAnswers = (count: number) =>
  waitFor(() => {
    expect(getAnswers()).toHaveLength(count);
    expect(getAnswers().at(-1)).toContain(ANSWER_END);
  });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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
      "Quadratic first{Shift>}{Enter}{/Shift}Second line",
    );
    await user.click(getSendButton());

    expect(getMessages()).toEqual(["Quadratic first\nSecond line"]);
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

    await user.type(getComposer(), "First quadratic question");
    await user.click(getSendButton());
    await waitForAnswers(1);

    await user.type(getComposer(), "Second quadratic question");
    await user.click(getSendButton());
    await waitForAnswers(2);

    expect(getMessages()).toEqual([
      "First quadratic question",
      "Second quadratic question",
    ]);
  });

  it("keeps the next message in the composer while an Answer streams", async () => {
    const { server, fetch, user } = await renderChat();
    server.holdBefore((_, sentText) => sentText.length > 0);

    await user.type(getComposer(), "First quadratic question");
    await user.click(getSendButton());
    await waitFor(() => expect(getAnswers()).toHaveLength(1));

    await user.type(getComposer(), "Second quadratic question");
    await user.click(getSendButton());

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(getComposer().value).toBe("Second quadratic question");

    server.release();
    await waitForAnswers(1);
  });

  it("sends on Enter and adds a line on Shift+Enter", async () => {
    const { fetch, user } = await renderChat();

    await user.type(
      getComposer(),
      "Quadratic line{Shift>}{Enter}{/Shift}Second",
    );
    expect(fetch).not.toHaveBeenCalled();
    expect(getComposer().value).toBe("Quadratic line\nSecond");

    await user.keyboard("{Enter}");

    expect(getMessages()).toEqual(["Quadratic line\nSecond"]);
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
    await waitFor(() => expect(getAnswers()[0]).toContain(ARABIC_ANSWER_END));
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
      "اعكس هذا النص",
    );
    await user.click(screen.getByRole("button", { name: "إرسال" }));

    expect(screen.getByRole("status").textContent).toContain(
      "جارٍ كتابة الإجابة…",
    );

    server.release();
    await waitFor(() =>
      expect(getTexts("الإجابة")[0]).toContain(ARABIC_ANSWER_END),
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("streams the Scripted answer, with the controls in Arabic", async () => {
    const { user } = await renderChat("ar");

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      "اعكس هذا النص",
    );
    await user.click(screen.getByRole("button", { name: "إرسال" }));

    expect(getTexts("أنت")).toEqual(["اعكس هذا النص"]);
    await waitFor(() =>
      expect(getTexts("الإجابة")[0]).toContain(ARABIC_ANSWER_END),
    );
  });

  it("gives each Message its own direction and mirrors the directional send icon in RTL", async () => {
    const { user } = await renderChat("ar");

    const sendButton = screen.getByRole("button", { name: "إرسال" });
    const sendIcon = sendButton.querySelector("svg");
    expect(sendIcon).not.toBeNull();
    expect(sendIcon?.getAttribute("class")).toContain("rtl:-scale-x-100");

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      "اعكس هذا النص",
    );
    await user.click(sendButton);

    await waitFor(() =>
      expect(getTexts("الإجابة")[0]).toContain(ARABIC_ANSWER_END),
    );

    const userArticle = screen.getByRole("article", { name: "أنت" });
    const answerArticle = screen.getByRole("article", { name: "الإجابة" });
    expect(userArticle.getAttribute("dir")).toBe("auto");
    expect(answerArticle.getAttribute("dir")).toBe("auto");
  });
});

describe("Tool calls and Sources", () => {
  it("shows the React 19 Tool call as pending, then done, before any text, then the Answer and its Sources", async () => {
    const { server, user } = await renderChat("ar");
    server.holdBefore((next) => next.type === "tool-output-available");

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      REACT_19_PROMPT,
    );
    await user.click(screen.getByRole("button", { name: "إرسال" }));

    // Pending state is visible before any text arrives.
    await waitFor(() =>
      expect(screen.getByText("جارٍ البحث في الويب…")).toBeDefined(),
    );
    expect(screen.queryByText(/أبرز المميزات/)).toBeNull();

    // Release tool output, hold before text starts to verify done state appears before text.
    server.holdBefore((next) => next.type === "text-start");
    server.release();

    await waitFor(() =>
      expect(screen.getByText("تم البحث في الويب")).toBeDefined(),
    );
    expect(screen.queryByText("جارٍ البحث في الويب…")).toBeNull();
    expect(screen.queryByText(/أبرز المميزات/)).toBeNull();

    // Release the rest of the Answer.
    server.release();

    await waitFor(() =>
      expect(getTexts("الإجابة")[0]).toContain("useActionState"),
    );

    const sourcesList = screen.getByRole("list", { name: "المصادر" });
    const links = Array.from(sourcesList.querySelectorAll("a"));

    expect(links.length).toBeGreaterThanOrEqual(3);
    expect(links[0]?.getAttribute("href")).toBe(
      "https://react.dev/blog/2024/12/05/react-19",
    );
    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
      expect(link.getAttribute("rel")).toContain("noreferrer");
    }
  });

  it("shows a failed Tool call with its error and no Sources", async () => {
    const failedAnswer: ScriptedAnswer = {
      id: "failed-search",
      language: "en",
      prompt: "Search for React 19",
      keywords: ["react"],
      steps: [
        {
          type: "tool-call",
          toolName: "webSearch",
          input: { query: "React 19" },
          error: "Search service timed out.",
        },
      ],
    };
    const { user } = await renderChat("en", {
      chooseAnswer: () => ({ answer: failedAnswer, isExactMatch: true }),
    });

    await user.type(getComposer(), "Search for React 19");
    await user.click(getSendButton());

    await waitFor(() =>
      expect(screen.getByText("Search failed")).toBeDefined(),
    );
    expect(screen.getByText("Search service timed out.")).toBeDefined();
    expect(screen.queryByRole("list", { name: "Sources" })).toBeNull();
  });

  it("stops showing a Tool call as running when the stream ends before its result", async () => {
    const server = createChatTestServer();
    const truncatedFetch = vi.fn(
      async (input: string | URL | Request, init?: RequestInit) => {
        const response = await server.fetch(input, init);
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        const stream = new ReadableStream<Uint8Array>({
          async pull(controller) {
            if (!reader) {
              controller.close();
              return;
            }
            const chunk = await reader.read();

            if (chunk.done) {
              controller.close();
              return;
            }
            controller.enqueue(chunk.value);
            if (decoder.decode(chunk.value).includes("tool-input-available")) {
              await reader.cancel();
              controller.close();
            }
          },
        });

        return new Response(stream, {
          status: response.status,
          headers: response.headers,
        });
      },
    );
    vi.stubGlobal("fetch", truncatedFetch);
    render(await ChatPage({ params: Promise.resolve({ locale: "en" }) }));
    const user = userEvent.setup();

    await user.type(getComposer(), REACT_19_PROMPT);
    await user.click(getSendButton());

    await waitFor(() =>
      expect(screen.getByText("Search stopped")).toBeDefined(),
    );
    expect(screen.queryByText("Searching the web…")).toBeNull();
    expect(screen.queryByRole("list", { name: "Sources" })).toBeNull();
  });

  it("renders Message parts in arrival order, with Sources under the Answer", async () => {
    const interleavedAnswer: ScriptedAnswer = {
      id: "interleaved",
      language: "en",
      prompt: "Check React 19 docs",
      keywords: ["react"],
      steps: [
        { type: "text", text: "First I will check the docs." },
        {
          type: "tool-call",
          toolName: "webSearch",
          input: { query: "React 19 release" },
          result: {
            sources: [
              {
                title: "React v19 – React",
                url: "https://react.dev/blog/2024/12/05/react-19",
                snippet: "React 19 release notes.",
              },
            ],
          },
        },
        { type: "text", text: "Here is what I found [1]." },
      ],
    };
    const { user } = await renderChat("en", {
      chooseAnswer: () => ({ answer: interleavedAnswer, isExactMatch: true }),
    });

    await user.type(getComposer(), "Check React 19 docs");
    await user.click(getSendButton());

    await waitFor(() =>
      expect(screen.getByText("Here is what I found [1].")).toBeDefined(),
    );

    const intro = screen.getByText("First I will check the docs.");
    const toolLabel = screen.getByText("Searched the web");
    const outro = screen.getByText("Here is what I found [1].");
    const sources = screen.getByRole("list", { name: "Sources" });

    expect(
      intro.compareDocumentPosition(toolLabel) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      toolLabel.compareDocumentPosition(outro) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      outro.compareDocumentPosition(sources) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
