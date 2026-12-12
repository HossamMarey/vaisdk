// @vitest-environment jsdom
/** The person's own Messages, formatted, with the real chat route behind them. */
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ScriptedAnswer } from "@sahm/shared/demo";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

const LABELS = {
  en: {
    composer: "Message",
    user: "You",
    answer: "Answer",
    copy: "Copy",
    copyCode: "Copy code",
    copyTable: "Copy table",
    citation: "Source 1: React",
  },
  ar: {
    composer: "الرسالة",
    user: "أنت",
    answer: "الإجابة",
    copy: "نسخ",
    copyCode: "نسخ الشيفرة",
    copyTable: "نسخ الجدول",
    citation: "المصدر 1: React",
  },
};

type Locale = keyof typeof LABELS;

/**
 * Opens the chat, where every Message is answered with `answerText`, after any
 * `stepsBefore` it.
 */
const openChat = async (
  locale: Locale = "en",
  answerText = "Noted.",
  stepsBefore: ScriptedAnswer["steps"] = [],
) => {
  const server = createChatTestServer({
    chooseAnswer: () => ({
      answer: {
        id: "test-answer",
        language: "en",
        prompt: "Go",
        keywords: ["go"],
        steps: [...stepsBefore, { type: "text", text: answerText }],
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
    const { send, getMessage, getAnswer } = await openChat("en", "Three\nFour");

    await send("One\nTwo");

    expect(getMessage().querySelectorAll("p")).toHaveLength(1);
    // Each line is drawn on its own, in the direction its words have.
    expect(getMessage().querySelectorAll("p [data-line]")).toHaveLength(2);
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

/** The Block of the prose, which is drawn in a paragraph. */
const getProseBlock = (article: Element) =>
  article.querySelector("p")?.closest("[data-markdown-block]");

describe("a Block's direction and language", () => {
  /** Each begins with code and a link in the other script. */
  const MESSAGES = {
    ar: "```ts\nconst total = 0;\n```\n\n`total` في [React](https://react.dev) لا يتغير.",
    en: "```py\n# المجموع\ntotal = 0\n```\n\n`المجموع` in [الدليل](https://react.dev) stays zero.",
  };
  const DIRECTIONS = { ar: "rtl", en: "ltr" } as const;

  it.each([
    ["ar", "en"],
    ["ar", "ar"],
    ["en", "en"],
    ["en", "ar"],
  ] as const)(
    "come from the prose of an %s Message that begins with code, in the %s UI",
    async (language, locale) => {
      const { send, getMessage, getAnswer } = await openChat(
        locale,
        MESSAGES[language],
      );

      await send(MESSAGES[language]);

      for (const article of [getMessage(), getAnswer()]) {
        // The article has no direction of its own: each Block does.
        expect(article.getAttribute("dir")).toBeNull();
        expect(getProseBlock(article)?.getAttribute("dir")).toBe(
          DIRECTIONS[language],
        );
        expect(getProseBlock(article)?.getAttribute("lang")).toBe(language);
        for (const code of article.querySelectorAll("pre, p code")) {
          expect(code.getAttribute("dir")).toBe("ltr");
          expect(code.getAttribute("lang")).toBe("en");
        }
      }
    },
  );

  it.each([
    ["en", "ltr"],
    ["ar", "rtl"],
  ] as const)(
    "follow the %s UI when a Message is only code",
    async (locale, dir) => {
      const { send, getMessage } = await openChat(locale);

      await send("```\nسهم\n```");

      const block = getMessage().querySelector("[data-markdown-block]");

      expect(block?.getAttribute("dir")).toBe(dir);
      expect(block?.getAttribute("lang")).toBe(locale);
      expect(getMessage().querySelector("pre")?.getAttribute("dir")).toBe(
        "ltr",
      );
    },
  );
});

describe("what a Message draws besides its text", () => {
  const SEARCH: ScriptedAnswer["steps"][number] = {
    type: "tool-call",
    toolName: "webSearch",
    input: { query: "react" },
    result: {
      sources: [
        { title: "React", url: "https://react.dev", snippet: "A library." },
      ],
    },
  };
  /** A code block's header, a Citation marker and a table, before any prose. */
  const MESSAGES = {
    ar: "```\ntotal = 0\n```\n\n[1]\n\n| الاسم | العدد |\n| --- | --- |\n| أ | 1 |",
    en: "```\nسهم\n```\n\n[1]\n\n| Name of item | Count |\n| --- | --- |\n| a | 1 |",
  };

  // The UI locale, and the other language the Message is in.
  it.each([
    ["ar", "en"],
    ["en", "ar"],
  ] as const)(
    "leaves its direction alone, with labels in the %s UI around an %s Message",
    async (locale, language) => {
      const { user, send, getMessage, getAnswer } = await openChat(
        locale,
        MESSAGES[language],
        [SEARCH],
      );
      const labels = LABELS[locale];

      await send(MESSAGES[language]);

      // Only the Answer has Sources, so only its marker is a Citation.
      expect(
        within(getAnswer()).getByRole("link", { name: labels.citation }),
      ).toBeDefined();
      expect(within(getMessage()).queryByRole("link")).toBeNull();
      expect(getMessage().textContent).toContain("[1]");

      for (const article of [getMessage(), getAnswer()]) {
        // Copying makes each button show words too.
        for (const name of [labels.copyCode, labels.copyTable]) {
          await user.click(within(article).getByRole("button", { name }));
        }

        // The labels in the buttons are in the UI's language, not the Block's.
        expect(
          article
            .querySelector("table")
            ?.closest("[lang]")
            ?.getAttribute("lang"),
        ).toBe(language);
      }
    },
  );
});
