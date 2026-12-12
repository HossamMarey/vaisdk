// @vitest-environment jsdom
/**
 * What the chat screen tells the Mascot, with the real chat route behind it.
 */
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ScriptedAnswer } from "@sahm/shared/demo";

import type { Locale } from "@/config/locales.const";
import { ChatScreen } from "@/modules/chat";
import { createMascotSignals, type MascotSignals } from "@/modules/mascot";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import { saveDemoSettings } from "./saved-settings";

const SEARCH_ANSWER: ScriptedAnswer = {
  id: "mascot-signals-test",
  language: "en",
  prompt: "Search test",
  keywords: ["search"],
  steps: [
    {
      type: "tool-call",
      toolName: "webSearch",
      input: { query: "hoopoes" },
      result: {
        sources: [
          { title: "Hoopoe", url: "https://a.test/", snippet: "A bird." },
        ],
      },
    },
    { type: "text", text: "Hoopoes carry news." },
  ],
};

/** Everything a subscriber was told: each input and what it became. */
const listen = (signals: MascotSignals) => {
  const heard: { name: string; value: unknown }[] = [];

  signals.subscribe((name, values) => {
    heard.push({
      name,
      value:
        name === "send" || name === "flip" ? undefined : (values[name] ?? null),
    });
  });
  const count = (wanted: string) =>
    heard.filter(({ name }) => name === wanted).length;

  return { heard, count };
};

const openChat = (locale: Locale = "en") => {
  saveDemoSettings();
  const server = createChatTestServer({
    chooseAnswer: () => ({ answer: SEARCH_ANSWER, isExactMatch: true }),
  });
  vi.stubGlobal("fetch", vi.fn(server.fetch));
  const signals = createMascotSignals();
  const { heard, count } = listen(signals);
  render(<ChatScreen locale={locale} mascotSignals={signals} />);

  return { server, signals, heard, count, user: userEvent.setup() };
};

const getBox = () =>
  screen.getByRole("textbox", { name: /^(Message|الرسالة)$/ });

const waitForAnswer = () =>
  waitFor(() => expect(screen.getByText(/carry news/)).toBeDefined());

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("the Mascot's signals from the composer", () => {
  it("follow focus into the composer and out of it", async () => {
    const { signals, user } = openChat();

    await user.click(getBox());
    expect(signals.read().isFocused).toBe(true);

    await user.click(screen.getByRole("heading", { level: 1 }));
    expect(signals.read().isFocused).toBe(false);
  });

  it("stay focused while focus moves within the composer", async () => {
    const { heard, user } = openChat();

    await user.type(getBox(), "Hi");
    await user.tab();

    expect(heard.filter(({ name }) => name === "isFocused")).toEqual([
      { name: "isFocused", value: true },
    ]);
  });

  it("say whether there is anything to send", async () => {
    const { signals, user } = openChat();

    await user.type(getBox(), "   ");
    expect(signals.read().isEmpty).toBe(true);

    await user.type(getBox(), "Hi");
    expect(signals.read().isEmpty).toBe(false);

    await user.clear(getBox());
    expect(signals.read().isEmpty).toBe(true);
  });

  it("say the person is typing, and that they paused", async () => {
    const { signals, user } = openChat();

    await user.type(getBox(), "Hoopoe");

    expect(signals.read().isTyping).toBe(true);
    expect(signals.read().typingPace).toBeGreaterThan(0);
    await waitFor(
      () =>
        expect(signals.read()).toMatchObject({
          isTyping: false,
          typingPace: 0,
        }),
      { timeout: 2000 },
    );
  });

  it("give the Text direction of the line the caret is on", async () => {
    const { signals, user } = openChat();

    await user.type(getBox(), "Tell me about the hoopoe");
    expect(signals.read().direction).toBe("ltr");

    await user.type(getBox(), "{Shift>}{Enter}{/Shift}حدثني عن الهدهد");
    expect(signals.read().direction).toBe("rtl");

    await user.keyboard("{ArrowUp}{Home}");
    expect(signals.read().direction).toBe("ltr");
  });

  it("start an empty composer in the UI locale's direction", () => {
    const { signals } = openChat("ar");

    expect(signals.read().direction).toBe("rtl");
  });

  it("fire send, and don't count clearing the draft as typing", async () => {
    const { signals, count, user } = openChat();

    await user.type(getBox(), "Search test{Enter}");

    expect(count("send")).toBe(1);
    expect(signals.read()).toMatchObject({ isTyping: false, isEmpty: true });
    await waitForAnswer();
  });

  it("fire send for a Starter suggestion too", async () => {
    const { count, user } = openChat();
    const suggestion = within(
      screen.getByRole("region", { name: "Starter suggestions" }),
    ).getAllByRole("button")[0]!;

    await user.click(suggestion);

    expect(count("send")).toBe(1);
    await waitForAnswer();
  });

  it("fire flip on each UI locale switch, and turn the empty line around", async () => {
    const { signals, count, user } = openChat();
    expect(count("flip")).toBe(0);

    await user.click(
      screen.getByRole("button", { name: "Switch language to العربية" }),
    );

    expect(count("flip")).toBe(1);
    expect(signals.read().direction).toBe("rtl");

    await user.click(
      screen.getByRole("button", { name: "تبديل اللغة إلى English" }),
    );
    expect(count("flip")).toBe(2);
  });

  it("never carry what is typed", async () => {
    const { heard, user } = openChat();

    await user.type(getBox(), "zanzibar قرطاج 4711{Enter}");
    await waitForAnswer();

    expect(heard.map(({ name }) => name)).toContain("isTyping");
    expect(JSON.stringify(heard)).not.toMatch(/zanzibar|قرطاج|4711/i);
    for (const { value } of heard) {
      expect(
        value === undefined ||
          typeof value === "boolean" ||
          typeof value === "number" ||
          value === "ltr" ||
          value === "rtl",
      ).toBe(true);
    }
  });
});

describe("the Mascot's signals from the Conversation", () => {
  it("say it's the hero only while the Conversation is empty", async () => {
    const { signals, user } = openChat();
    expect(signals.read().isHero).toBe(true);

    await user.type(getBox(), "Search test{Enter}");

    expect(signals.read().isHero).toBe(false);
    await waitForAnswer();
  });

  it("say a Tool call is pending, until its Sources arrive", async () => {
    const { server, signals, user } = openChat();
    server.holdBefore((next) => next.type === "tool-output-available");

    await user.type(getBox(), "Search test{Enter}");

    await waitFor(() => expect(signals.read().isSearching).toBe(true));
    expect(signals.read().isStreaming).toBe(true);

    server.release();
    await waitForAnswer();
    expect(signals.read().isSearching).toBe(false);
  });

  it("say an Answer is streaming, until it ends", async () => {
    const { server, signals, user } = openChat();
    server.holdBefore((next) => next.type === "text-delta");

    await user.type(getBox(), "Search test{Enter}");

    await waitFor(() => expect(signals.read().isStreaming).toBe(true));
    server.release();
    await waitFor(() => expect(signals.read().isStreaming).toBe(false));
    expect(signals.read()).toMatchObject({
      hasError: false,
      isStopped: false,
    });
  });

  it("say the Answer failed, until the next one is on its way", async () => {
    const { server, signals, user } = openChat();
    server.holdBefore((next) => next.type === "text-delta");
    await user.type(getBox(), "Search test{Enter}");
    await waitFor(() => expect(signals.read().isStreaming).toBe(true));

    server.fail(new Error("connection lost"));

    await waitFor(() => expect(signals.read().hasError).toBe(true));
    expect(signals.read()).toMatchObject({
      isStreaming: false,
      isSearching: false,
    });
  });

  it("say the person stopped the Answer, until the next one", async () => {
    const { server, signals, user } = openChat();
    server.holdBefore((next) => next.type === "text-delta");
    await user.type(getBox(), "Search test{Enter}");
    await waitFor(() => expect(signals.read().isStreaming).toBe(true));

    await user.click(screen.getByRole("button", { name: "Stop" }));

    await waitFor(() => expect(signals.read().isStopped).toBe(true));
    expect(signals.read().isStreaming).toBe(false);

    await user.type(getBox(), "Search test{Enter}");
    expect(signals.read().isStopped).toBe(false);
    await waitForAnswer();
  });
});
