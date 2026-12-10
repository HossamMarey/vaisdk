// @vitest-environment jsdom
/** Reasoning on the chat screen, with the real routes behind it. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveLiveSettings } from "./saved-settings";

const QUESTION = "What is the capital of Egypt?";
const THOUGHT = "The person asks about Egypt.";

const openChat = async (locale = "en") => {
  const server = createChatTestServer();
  const fetch = vi.fn(server.fetch);
  vi.stubGlobal("fetch", fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, fetch, user: userEvent.setup() };
};

const ask = (user: ReturnType<typeof userEvent.setup>, text = QUESTION) =>
  user.type(screen.getByRole("textbox", { name: "Message" }), `${text}{Enter}`);

const getAnswers = () =>
  screen
    .queryAllByRole("article", { name: "Answer" })
    .map((article) => article.textContent);
const queryThinkingButtons = () =>
  screen.queryAllByRole("button", { name: "Thinking…" });
const getThinkingButton = () =>
  screen.getByRole("button", { name: "Thinking…" });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe.each([
  ["Google", "google", "gemini-3.5-flash-lite"],
  ["Anthropic", "anthropic", "claude-haiku-5-5"],
])("Reasoning from %s", (_, provider, model) => {
  it("is folded above the Answer's text, and a click opens and closes it", async () => {
    saveLiveSettings(provider, model);
    const { server, user } = await openChat();
    server.provider.thinkWith("The person asks ", "about Egypt.");
    server.provider.answerWith("Cairo.");

    await ask(user);
    await waitFor(() => expect(getAnswers()[0]).toContain("Cairo."));

    expect(getThinkingButton().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText(THOUGHT)).toBeNull();

    await user.click(getThinkingButton());

    expect(getThinkingButton().getAttribute("aria-expanded")).toBe("true");
    const thought = screen.getByText(THOUGHT);
    expect(thought.compareDocumentPosition(screen.getByText("Cairo."))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );

    await user.click(getThinkingButton());

    expect(screen.queryByText(THOUGHT)).toBeNull();
  });
});

/** Asks Google, and holds it after its Reasoning, before any text. */
const holdWhileThinking = async () => {
  saveLiveSettings();
  const chat = await openChat();
  chat.server.provider.thinkWith(THOUGHT);
  chat.server.provider.answerWith("Cairo.");
  chat.server.provider.holdBefore((_, nextText) => nextText !== undefined);
  await ask(chat.user);
  await waitFor(() => expect(getThinkingButton()).toBeDefined());

  return chat;
};

/** Whether the screen says the Model is still thinking. */
const isThinking = () =>
  getThinkingButton().closest("[aria-busy='true']") !== null;

describe("an Answer with only Reasoning so far", () => {
  it("shows the Model thinking, not a failure or an empty wait", async () => {
    await holdWhileThinking();

    expect(isThinking()).toBe(true);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("button", { name: "Stop" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Regenerate" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
  });

  it("opens by keyboard, and stays open as the text arrives", async () => {
    const { server, user } = await holdWhileThinking();

    getThinkingButton().focus();
    await user.keyboard("{Enter}");
    expect(screen.getByText(THOUGHT)).toBeDefined();

    server.provider.release();

    await waitFor(() => expect(getAnswers()[0]).toContain("Cairo."));
    expect(screen.getByText(THOUGHT)).toBeDefined();
    expect(isThinking()).toBe(false);
    getThinkingButton().focus();
    await user.keyboard(" ");
    expect(screen.queryByText(THOUGHT)).toBeNull();
  });
});

describe("a Provider that gives no words of its Reasoning", () => {
  it("shows no empty block, and goes on waiting for the text", async () => {
    saveLiveSettings("openai", "gpt-6-luna");
    const { server, user } = await openChat();
    server.provider.thinkWith("Never sent.");
    server.provider.answerWith("Cairo.");
    server.provider.holdBefore((_, nextText) => nextText !== undefined);

    await ask(user);
    // The empty Reasoning has arrived by now.
    await waitFor(() => expect(server.provider.requests).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(screen.getByRole("status").textContent).toContain("Answering…");
    expect(queryThinkingButtons()).toEqual([]);
    expect(getAnswers()).toEqual([]);

    server.provider.release();
    await waitFor(() => expect(getAnswers()).toEqual(["Cairo."]));
    expect(queryThinkingButtons()).toEqual([]);
  });
});

describe.each([
  ["Google", "google", "gemini-3.5-flash-lite"],
  ["Anthropic", "anthropic", "claude-haiku-5-5"],
])("after an Answer with Reasoning from %s", (_, provider, model) => {
  const answer = async () => {
    saveLiveSettings(provider, model);
    const chat = await openChat();
    chat.server.provider.thinkWith(THOUGHT);
    chat.server.provider.answerWith("Cairo.");
    await ask(chat.user);
    await screen.findByRole("button", { name: "Regenerate" });
    return chat;
  };

  it("Copy leaves the Reasoning out, open or not", async () => {
    const { user } = await answer();
    await user.click(getThinkingButton());

    await user.click(screen.getByRole("button", { name: "Copy" }));

    expect(await navigator.clipboard.readText()).toBe("Cairo.");
  });

  it("the next Message doesn't send the Reasoning back", async () => {
    const { server, fetch, user } = await answer();

    await ask(user, "And of Sudan?");
    await waitFor(() => expect(getAnswers()).toHaveLength(2));

    expect(String(fetch.mock.calls[1]?.[1]?.body)).toContain("Cairo.");
    expect(String(fetch.mock.calls[1]?.[1]?.body)).not.toContain(THOUGHT);
    expect(JSON.stringify(server.provider.requests[1]?.body)).not.toContain(
      THOUGHT,
    );
  });
});
