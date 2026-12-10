// @vitest-environment jsdom
/** The chat screen, with its requests answered by the real chat route. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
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
});

describe("chat screen in Arabic", () => {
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
});
