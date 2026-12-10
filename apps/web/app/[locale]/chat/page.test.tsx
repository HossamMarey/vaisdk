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

import {
  createChatTestServer,
  userMessage,
} from "../../api/chat/chat-test-server";
import ChatPage from "./page";

/** The first and last words of the quadratic formula Scripted answer. */
const ANSWER_START = "The **quadratic formula** solves";
const ANSWER_END = "So the solutions are $x = 3$ and $x = -1$.";
/** The last words of the Arabic Scripted answer about reversing text. */
const ARABIC_ANSWER_END = "[توثيق MDN]";

const renderChat = async (locale = "en") => {
  const server = createChatTestServer();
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

const QUESTION = "Explain the quadratic formula";
const ERROR_MESSAGE = "Something went wrong, and the answer didn't finish.";
const getRetryButton = () => screen.getByRole("button", { name: "Retry" });
/** Waits for the error, and gives back everything it says. */
const findError = async () => (await screen.findByRole("alert")).textContent;

describe("chat screen when an Answer fails", () => {
  it("shows an error when the request fails at once, and Retry recovers", async () => {
    const { fetch, user } = await renderChat();
    fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await user.type(getComposer(), QUESTION);
    await user.click(getSendButton());

    expect(await findError()).toBe(`${ERROR_MESSAGE}Retry`);
    expect(document.body.textContent).not.toContain("Failed to fetch");

    await user.click(getRetryButton());

    await waitForAnswers(1);
    expect(getMessages()).toEqual([QUESTION]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it.each([
    [400, "invalid_request", {}],
    [
      501,
      "live_mode_unavailable",
      { mode: "live", messages: [userMessage(QUESTION)] },
    ],
  ])(
    "shows the error when the route answers %i, and Retry recovers",
    async (status, error, body) => {
      const { server, fetch, user } = await renderChat();
      // The real route turns down this body, sent in place of the screen's own.
      fetch.mockImplementationOnce((input, init) =>
        server.fetch(input, { ...init, body: JSON.stringify(body) }),
      );

      await user.type(getComposer(), QUESTION);
      await user.click(getSendButton());

      expect(await findError()).toBe(`${ERROR_MESSAGE}Retry`);
      expect((await fetch.mock.results[0]?.value)?.status).toBe(status);
      expect(document.body.textContent).not.toContain(error);

      await user.click(getRetryButton());

      await waitForAnswers(1);
      expect(getMessages()).toEqual([QUESTION]);
      expect(screen.queryByRole("alert")).toBeNull();
    },
  );

  it("keeps the partial text and the unsent text when the stream breaks", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));

    await user.type(getComposer(), QUESTION);
    await user.click(getSendButton());
    await waitFor(() => expect(getAnswers()[0]).toContain("discriminant"));
    await user.type(getComposer(), "My next question");

    server.fail(new TypeError("socket hang up"));

    expect(await findError()).toBe(`${ERROR_MESSAGE}Retry`);
    expect(getAnswers()[0]).toContain(ANSWER_START);
    expect(getAnswers()[0]).toContain("discriminant");
    expect(getAnswers()[0]).not.toContain(ANSWER_END);
    // The error ends the Conversation, after what arrived of the Answer.
    expect(
      screen
        .getByRole("article", { name: "Answer" })
        .compareDocumentPosition(screen.getByRole("alert")),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(getComposer().value).toBe("My next question");
    expect(document.body.textContent).not.toContain("socket hang up");

    await user.click(getRetryButton());

    await waitForAnswers(1);
    expect(getMessages()).toEqual([QUESTION]);
    expect(getComposer().value).toBe("My next question");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the error and Retry in Arabic", async () => {
    const { fetch, user } = await renderChat("ar");
    fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      "اشرح المعادلة التربيعية",
    );
    await user.click(screen.getByRole("button", { name: "إرسال" }));

    expect(await findError()).toBe("حدث خطأ، ولم تكتمل الإجابة.إعادة المحاولة");

    await user.click(screen.getByRole("button", { name: "إعادة المحاولة" }));

    await waitFor(() =>
      expect(getTexts("الإجابة")[0]).toContain(ARABIC_ANSWER_END),
    );
    expect(getTexts("أنت")).toEqual(["اشرح المعادلة التربيعية"]);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

/** Stopping aborts the request, which fails it with an `AbortError`. */
describe("chat screen when an Answer is stopped", () => {
  const abortError = new DOMException(
    "This operation was aborted",
    "AbortError",
  );

  /** Waits until another Message can be sent: the Answer is over. */
  const waitUntilReady = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.type(getComposer(), "Next");
    await waitFor(() => expect(getSendButton().disabled).toBe(false));
  };

  it("shows no error before the response arrives", async () => {
    const { fetch, user } = await renderChat();
    fetch.mockRejectedValueOnce(abortError);

    await user.type(getComposer(), QUESTION);
    await user.click(getSendButton());
    await waitUntilReady(user);

    expect(screen.queryByRole("alert")).toBeNull();
    expect(getMessages()).toEqual([QUESTION]);
  });

  it("shows no error mid-stream, and keeps the partial text", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));

    await user.type(getComposer(), QUESTION);
    await user.click(getSendButton());
    await waitFor(() => expect(getAnswers()[0]).toContain("discriminant"));

    server.fail(abortError);
    await waitUntilReady(user);

    expect(screen.queryByRole("alert")).toBeNull();
    expect(getAnswers()[0]).toContain("discriminant");
  });
});
