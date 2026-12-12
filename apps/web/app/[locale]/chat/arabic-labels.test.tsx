// @vitest-environment jsdom
/** No English label is left in the Arabic UI, in any component the chat screen shows. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PROVIDERS } from "@sahm/shared";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveLiveSettings } from "./saved-settings";

const REACT_19_PROMPT = "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر";
const COMPARISON_PROMPT =
  "قارن بين مكونات الخادم ومكونات العميل في React في جدول مع مثال برمجي";

/** Names that are the same in every language. */
const PROPER_NAMES = [
  "API",
  // The language switcher names the other language in that language.
  "English",
  ...Object.values(PROVIDERS).flatMap(({ name, models }) => [
    name,
    ...models.map((model) => model.name),
  ]),
];

/** What a person reads or hears on a control, outside any code. */
const LABELLED = [
  "button",
  "label",
  "legend",
  "option",
  "th",
  "summary",
  "[role=dialog] h2",
  "[role=tooltip]",
  "[role=menuitem]",
  "[role=menuitemradio]",
  "[data-slot=badge]",
  "[data-slot=alert]",
  "[data-slot=code-block-header]",
].join(",");

/**
 * Code, text that says it is in another language, and the starter prompts:
 * what a person would send, so in the language it was written in.
 */
const isOtherContent = (element: Element) =>
  element.closest(
    "pre, code, [lang]:not([lang=ar]), [aria-label='اقتراحات للبدء'] li",
  );

/** The saved API key, shown masked. */
const MASKED_KEY = /•+\S*/g;

/** Every label on the page that holds a Latin word, other than a proper name. */
const findEnglishLabels = () => {
  const properNames = new RegExp(
    PROPER_NAMES.map((name) => name.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .sort((a, b) => b.length - a.length)
      .join("|"),
    "g",
  );
  const labels: string[] = [];

  for (const element of document.body.querySelectorAll("*")) {
    for (const attribute of ["aria-label", "placeholder", "title", "alt"]) {
      const value = element.getAttribute(attribute);
      if (value && !isOtherContent(element)) labels.push(value);
    }
    if (element.matches(LABELLED) && !isOtherContent(element)) {
      labels.push(element.textContent ?? "");
    }
  }

  return [...new Set(labels)].filter((label) =>
    /[A-Za-z]{2,}/.test(label.replace(properNames, "").replace(MASKED_KEY, "")),
  );
};

const openChat = async () => {
  const server = createChatTestServer();
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale: "ar" }) }));

  return { server, user: userEvent.setup() };
};

const ask = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
  await user.type(
    screen.getByRole("textbox", { name: "الرسالة" }),
    `${text}{Enter}`,
  );
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: "إيقاف" })).toBeNull(),
  );
};

beforeEach(() => saveLiveSettings());

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("the check itself", () => {
  it("finds an English label, but not a name, code or a prompt in English", () => {
    document.body.innerHTML = `
      <button aria-label="Close"></button>
      <button>Copied</button>
      <button aria-label="Gemini 4 Neon"></button>
      <button aria-label="إغلاق"></button>
      <pre><button>Copy</button></pre>
      <button lang="en">Explain this</button>`;

    expect(findEnglishLabels()).toEqual(["Close", "Copied"]);

    document.body.innerHTML = "";
  });
});

describe("the Arabic chat screen", () => {
  it("has no English label before anything is asked", async () => {
    const { user } = await openChat();

    expect(screen.getAllByRole("button").length).toBeGreaterThan(0);
    expect(findEnglishLabels()).toEqual([]);

    await user.click(screen.getByRole("button", { name: /^النموذج/ }));
    expect(findEnglishLabels()).toEqual([]);
  });

  it("has none on an Answer with Sources, Reasoning and a Tool call", async () => {
    const { user } = await openChat();

    await ask(user, REACT_19_PROMPT);

    expect(screen.getAllByRole("article", { name: "الإجابة" })).toHaveLength(1);
    expect(findEnglishLabels()).toEqual([]);
  });

  it("has none on an Answer with a table and code, or in find, settings and the pickers", async () => {
    const { user } = await openChat();

    await ask(user, COMPARISON_PROMPT);
    expect(findEnglishLabels()).toEqual([]);

    await user.click(screen.getByRole("button", { name: "البحث في المحادثة" }));
    expect(findEnglishLabels()).toEqual([]);

    await user.click(
      screen.getByRole("button", { name: "إعدادات الذكاء الاصطناعي" }),
    );
    expect(await screen.findByRole("dialog")).toBeDefined();
    expect(findEnglishLabels()).toEqual([]);
  });
});
