// @vitest-environment jsdom
/** Sending while an Answer streams, with the real routes behind the chat. */
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings, saveLiveSettings } from "./saved-settings";

/** Words from the last sentence of the quadratic formula Scripted answer. */
const ANSWER_END = "So the solutions are";

const openChat = async (locale = "en") => {
  const server = createChatTestServer();
  const fetch = vi.fn(server.fetch);
  vi.stubGlobal("fetch", fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, fetch, user: userEvent.setup() };
};

type Chat = Awaited<ReturnType<typeof openChat>>;

const getComposer = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" });
const getTexts = (name: string) =>
  screen
    .queryAllByRole("article", { name })
    .map((article) => article.textContent);
const getMessages = () => getTexts("You");
const getAnswers = () => getTexts("Answer");

const queryQueue = () =>
  screen.queryByRole("list", { name: "Queued messages" });
const getQueued = () =>
  Array.from(queryQueue()?.querySelectorAll("li") ?? [], (item) =>
    item.textContent?.trim(),
  );

/** Asks a question whose Answer stops partway, until released. */
const askAndHold = async (
  { server, user }: Chat,
  text = "First quadratic question",
) => {
  server.holdBefore((_, sentText) => sentText.includes("discriminant"));
  await user.type(getComposer(), `${text}{Enter}`);
  await waitFor(() => expect(getAnswers().at(-1)).toContain("discriminant"));
};

const waitForAnswers = (count: number) =>
  waitFor(() => {
    expect(getAnswers()).toHaveLength(count);
    expect(getAnswers().at(-1)).toContain(ANSWER_END);
  });

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("queueing a Message while an Answer streams", () => {
  it("holds it above the composer on Enter, and sends it when the Answer ends", async () => {
    const chat = await openChat();
    await askAndHold(chat);

    await chat.user.type(getComposer(), "Second quadratic question{Enter}");

    expect(getQueued()).toEqual(["Second quadratic question"]);
    expect(getComposer().value).toBe("");
    expect(getMessages()).toEqual(["First quadratic question"]);
    expect(chat.fetch).toHaveBeenCalledTimes(1);

    chat.server.release();

    await waitForAnswers(2);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Second quadratic question",
    ]);
    expect(queryQueue()).toBeNull();
  });
});

describe("the composer's buttons", () => {
  const queryButtons = () =>
    ["Send", "Queue", "Stop"].filter((name) =>
      screen.queryByRole("button", { name }),
    );

  it("offers Stop while empty, and Queue with Stop beside it once it holds text", async () => {
    const chat = await openChat();
    expect(queryButtons()).toEqual(["Send"]);

    await askAndHold(chat);
    expect(queryButtons()).toEqual(["Stop"]);

    await chat.user.type(getComposer(), "   ");
    expect(queryButtons()).toEqual(["Stop"]);

    await chat.user.type(getComposer(), "Second quadratic question");
    expect(queryButtons()).toEqual(["Queue", "Stop"]);

    await chat.user.click(screen.getByRole("button", { name: "Queue" }));

    expect(getQueued()).toEqual(["Second quadratic question"]);
    expect(getComposer().value).toBe("");
    expect(queryButtons()).toEqual(["Stop"]);

    chat.server.release();
    await waitForAnswers(2);
    await waitFor(() => expect(queryButtons()).toEqual(["Send"]));
  });

  it("moves focus to the composer when the Answer ends and takes Stop away from under it", async () => {
    const chat = await openChat();
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question");
    screen.getByRole("button", { name: "Stop" }).focus();

    chat.server.release();

    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Stop" })).toBeNull(),
    );
    expect(document.activeElement).toBe(getComposer());
  });
});

describe("the Queued messages", () => {
  const getRemoveButton = (text: string) => {
    const item = screen.getByText(text).closest("li");

    if (!item) {
      throw new Error(`${text} isn't queued`);
    }
    return within(item).getByRole("button", { name: "Remove" });
  };

  it("show in order, and each is sent after the Answer before it", async () => {
    const chat = await openChat();
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question{Enter}");
    await chat.user.type(getComposer(), "Third quadratic question{Enter}");

    expect(getQueued()).toEqual([
      "Second quadratic question",
      "Third quadratic question",
    ]);

    chat.server.release();

    await waitForAnswers(3);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Second quadratic question",
      "Third quadratic question",
    ]);
  });

  it("each have Remove, which keeps that one from being sent", async () => {
    const chat = await openChat();
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question{Enter}");
    await chat.user.type(getComposer(), "Third quadratic question{Enter}");

    await chat.user.click(getRemoveButton("Second quadratic question"));

    expect(getQueued()).toEqual(["Third quadratic question"]);
    expect(document.activeElement).toBe(getComposer());

    chat.server.release();

    await waitForAnswers(2);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Third quadratic question",
    ]);
  });
});

describe("sending a Queued message by itself", () => {
  it("uses the Model and Effort chosen at that moment, not when it was queued", async () => {
    saveLiveSettings();
    const { server, user } = await openChat();
    server.provider.holdBefore((sentText) => sentText.length > 0);
    await user.type(getComposer(), "First question{Enter}");
    await waitFor(() => expect(getAnswers()).toEqual(["A real"]));
    await user.type(getComposer(), "Second question{Enter}");

    await user.click(screen.getByRole("button", { name: /^Model:/ }));
    await user.click(
      screen.getByRole("menuitemradio", { name: "Gemini 4 Neon" }),
    );
    await user.click(screen.getByRole("button", { name: /^Effort:/ }));
    await user.click(screen.getByRole("menuitemradio", { name: "High" }));
    server.provider.release();

    await waitFor(() => expect(getAnswers()).toHaveLength(2));
    const request = server.provider.requests.at(-1);
    expect(request?.url.pathname).toBe(
      "/v1beta/models/gemini-4-neon:streamGenerateContent",
    );
    expect(request?.body).toHaveProperty(
      "generationConfig.thinkingConfig.thinkingLevel",
      "high",
    );
  });

  it("counts an Answer cut off at the length limit as finished", async () => {
    saveLiveSettings();
    const { server, user } = await openChat();
    server.provider.cutOff();
    server.provider.holdBefore((sentText) => sentText.length > 0);
    await user.type(getComposer(), "First question{Enter}");
    await waitFor(() => expect(getAnswers()).toEqual(["A real"]));
    await user.type(getComposer(), "Second question{Enter}");

    server.provider.release();

    await waitFor(() =>
      expect(getMessages()).toEqual(["First question", "Second question"]),
    );
    expect(screen.getAllByText("Cut off at the length limit")).not.toEqual([]);
  });
});
