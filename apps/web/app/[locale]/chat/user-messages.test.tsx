// @vitest-environment jsdom
/** The person's own Messages, formatted, with the real chat route behind them. */
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

const LABELS = {
  en: {
    composer: "Message",
    user: "You",
    answer: "Answer",
    copy: "Copy",
  },
  ar: {
    composer: "الرسالة",
    user: "أنت",
    answer: "الإجابة",
    copy: "نسخ",
  },
};

type Locale = keyof typeof LABELS;

/** Opens the chat, where every Message is answered with `answerText`. */
const openChat = async (locale: Locale = "en", answerText = "Noted.") => {
  const server = createChatTestServer({
    chooseAnswer: () => ({
      answer: {
        id: "test-answer",
        language: "en",
        prompt: "Go",
        keywords: ["go"],
        steps: [{ type: "text", text: answerText }],
      },
      isExactMatch: true,
    }),
  });
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));
  const user = userEvent.setup();
  const labels = LABELS[locale];
  /** Pastes `text` into the composer, sends it, and waits for the Answer. */
  const send = async (text: string) => {
    await user.click(screen.getByRole("textbox", { name: labels.composer }));
    await user.paste(text);
    await user.keyboard("{Enter}");
    await screen.findByRole("button", { name: labels.copy });
  };
  const getMessage = () => screen.getByRole("article", { name: labels.user });
  const getAnswer = () => screen.getByRole("article", { name: labels.answer });

  return { user, send, getMessage, getAnswer };
};

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("a formatted user Message", () => {
  it("shows Markdown as formatting, not as markers", async () => {
    const { send, getMessage } = await openChat();

    await send(
      "## My code\n\nIt is **slow**:\n\n- in `render`\n- on load\n\n```ts\nconst a = 1;\n```",
    );
    const message = within(getMessage());

    expect(
      message.getByRole("heading", { level: 3, name: "My code" }),
    ).toBeDefined();
    expect(message.getAllByRole("listitem")).toHaveLength(2);
    expect(getMessage().querySelector("strong")?.textContent).toBe("slow");
    expect(getMessage().querySelector("pre")?.textContent).toContain(
      "const a = 1;",
    );
    expect(getMessage().textContent).not.toMatch(/\*\*|##|`/);
  });

  it("keeps a single line break, which an Answer doesn't", async () => {
    const { send, getMessage, getAnswer } = await openChat(
      "en",
      "Three\nFour",
    );

    await send("One\nTwo");

    expect(getMessage().querySelectorAll("p")).toHaveLength(1);
    expect(getMessage().querySelectorAll("br")).toHaveLength(1);
    expect(getAnswer().querySelector("br")).toBeNull();
  });

  it("shows HTML as the text that was typed", async () => {
    const { send, getMessage } = await openChat();
    const html = '<img src="x" onerror="alert(1)">\n<b>not bold</b>';

    await send(html);

    expect(getMessage().querySelector("img, b")).toBeNull();
    expect(getMessage().textContent).toBe(html);
  });

  it("never turns [1] into a Citation", async () => {
    const { send, getMessage } = await openChat();
    const text = "What do [1] and [1][2] back?";

    await send(text);

    expect(getMessage().textContent).toBe(text);
    expect(within(getMessage()).queryByRole("link")).toBeNull();
    expect(within(getMessage()).queryByRole("button")).toBeNull();
  });
});
