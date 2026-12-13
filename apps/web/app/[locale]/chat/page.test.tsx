// @vitest-environment jsdom
/** The chat screen, with its requests answered by the real chat route. */
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  QUADRATIC_FORMULA_ANSWER,
  type ScriptedAnswer,
} from "@sahm/shared/demo";

import {
  createChatTestServer,
  userMessage,
} from "../../api/chat/chat-test-server";
import ChatPage from "./page";

/** Words from the first and last sentences of the quadratic formula Scripted answer. */
const ANSWER_START = "The quadratic formula solves";
const ANSWER_END = "So the solutions are";
const REACT_19_PROMPT = "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر";
/** The last words of the Arabic Scripted answer about reversing text. */
const ARABIC_ANSWER_END = "التفاصيل في توثيق MDN.";

const STORAGE_KEY = "sahm.ai-settings.v1";
const DEMO_SETTINGS = JSON.stringify({
  state: { settings: { mode: "demo" } },
  version: 0,
});

const renderChat = async (
  locale = "en",
  options?: Parameters<typeof createChatTestServer>[0],
) => {
  window.localStorage.setItem(STORAGE_KEY, DEMO_SETTINGS);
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
  window.localStorage.clear();
});

describe("chat screen", () => {
  it("shows a short welcome in an empty Conversation and hides it after sending", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((next) => next.type === "start");

    expect(
      screen.getByRole("heading", {
        name: "What would you like to explore today?",
      }),
    ).toBeDefined();

    await user.type(getComposer(), "Explain the quadratic formula");
    await user.click(getSendButton());

    expect(
      screen.queryByRole("heading", {
        name: "What would you like to explore today?",
      }),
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

  it("keeps room for the scrollbar, so its arrival doesn't rewrap the text", async () => {
    await renderChat();
    const scroller = screen
      .getByRole("main")
      .querySelector("[data-scroll-area]");

    // jsdom has no scrollbars, so the class that keeps their room stands for it.
    expect(scroller?.classList).toContain("overflow-y-auto");
    // On both sides, so the Conversation stays in line with the composer.
    expect(scroller?.classList).toContain("scrollbar-gutter-both");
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

  it("keeps line breaks in Messages", async () => {
    const { user } = await renderChat();

    await user.type(
      getComposer(),
      "Quadratic first{Shift>}{Enter}{/Shift}Second line",
    );
    await user.click(getSendButton());

    expect(getMessages()).toEqual(["Quadratic first\nSecond line"]);
    await waitForAnswers(1);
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

  it("sends the text untrimmed, character for character", async () => {
    const { fetch, user } = await renderChat();
    const typed = "  Quadratic  **first**  \n\n    indented\n";

    await user.click(getComposer());
    await user.paste(typed);
    await user.keyboard("{Enter}");

    const { messages } = JSON.parse(String(fetch.mock.lastCall?.[1]?.body)) as {
      messages: { parts: { text: string }[] }[];
    };
    expect(messages.at(-1)?.parts.map(({ text }) => text)).toEqual([typed]);
    await waitForAnswers(1);
  });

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

describe("the Enter that belongs to an input method", () => {
  it.each([
    ["isComposing is true", { isComposing: true }],
    // Safari can report the Enter that ends a word with `isComposing` false.
    ["keyCode is 229", { keyCode: 229 }],
  ])("does nothing when %s", async (_, init) => {
    const { fetch, user } = await renderChat();
    await user.type(getComposer(), "مرحبا");

    const isLeftAlone = fireEvent.keyDown(getComposer(), {
      key: "Enter",
      ...init,
    });

    expect(isLeftAlone).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
    expect(getComposer().value).toBe("مرحبا");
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

    await user.type(getComposer(), "First quadratic question{Enter}");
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

  it.each([
    ["before the stream starts", "start"],
    ["before the first word", "text-delta"],
    ["mid-stream", "text-end"],
  ])("shows no error when Stop is clicked %s", async (_, chunkType) => {
    const { server, user } = await renderChat();
    server.holdBefore((next) => next.type === chunkType);

    await user.type(getComposer(), "Explain the quadratic formula{Enter}");
    if (chunkType === "text-end") {
      await waitFor(() => expect(getAnswers()[0]).toContain(ANSWER_END));
    }
    await user.click(screen.getByRole("button", { name: "Stop" }));

    await waitFor(() => expect(getRegenerateButton()).toBeDefined());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("leaves a Tool call it cuts short as stopped, not running", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((next) => next.type === "tool-output-available");

    await user.type(getComposer(), `${REACT_19_PROMPT}{Enter}`);
    await waitFor(() =>
      expect(document.querySelector("[aria-busy='true']")?.textContent).toBe(
        "Searching for React 19 new features Actions useActionState docs…",
      ),
    );
    await user.click(screen.getByRole("button", { name: "Stop" }));

    await waitFor(() =>
      expect(screen.getByText("Search stopped")).toBeDefined(),
    );
    expect(document.querySelector("[aria-busy='true']")).toBeNull();
    expect(screen.queryByRole("list", { name: "Sources" })).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    // There is no text to copy, but the Answer can still be asked for again.
    expect(queryCopyButtons()).toEqual([]);
    expect(getRegenerateButton()).toBeDefined();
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

    await user.type(getComposer(), "First quadratic question{Enter}");
    await waitForAnswers(1);
    await user.type(getComposer(), "Second quadratic question{Enter}");
    await waitForAnswers(2);

    expect(queryRegenerateButtons()).toHaveLength(1);
    const latestAnswer = screen.getAllByRole("article", { name: "Answer" })[1];
    expect(latestAnswer?.compareDocumentPosition(getRegenerateButton())).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );

    await user.click(getRegenerateButton());
    await waitForAnswers(2);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Second quadratic question",
    ]);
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
      chooseAnswer: () => ({ answer: SEARCHED_ANSWER, isExactMatch: false }),
    });

    await user.type(getComposer(), "Search the web{Enter}");
    await waitFor(() => expect(getCopyButton()).toBeDefined());
    await waitFor(() => expect(getSendButton()).toBeDefined());

    // Everything that Copy has to leave out is on the screen.
    expect(screen.getByRole("note")).toBeDefined();
    expect(
      screen.getByRole("button", { name: "Searched 1 source" }),
    ).toBeDefined();
    expect(screen.getByRole("list", { name: "Sources" })).toBeDefined();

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

    await user.type(getComposer(), "First quadratic question{Enter}");
    await waitForAnswers(1);
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));
    await user.type(getComposer(), "Second quadratic question{Enter}");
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

    // The Markdown as written, as far as it got.
    const copied = await navigator.clipboard.readText();
    const whole = QUADRATIC_FORMULA_ANSWER.steps
      .map(({ text }) => text)
      .join("");
    expect(copied).toContain("The **quadratic formula** solves");
    expect(copied).toContain("discriminant");
    expect(whole.startsWith(copied)).toBe(true);
    expect(copied).not.toBe(whole);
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
      screen.getByRole("heading", { name: "ما الذي تودّ استكشافه اليوم؟" }),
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

  it("names Stop, Regenerate and Copy in Arabic", async () => {
    const { server, user } = await renderChat("ar");
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      "quadratic{Enter}",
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
      "اعكس هذا النص",
    );
    await user.click(sendButton);

    await waitFor(() =>
      expect(getTexts("الإجابة")[0]).toContain(ARABIC_ANSWER_END),
    );

    const userArticle = screen.getByRole("article", { name: "أنت" });
    const answerArticle = screen.getByRole("article", { name: "الإجابة" });
    // Each Block has its own direction, so the article has none.
    expect(userArticle.getAttribute("dir")).toBeNull();
    expect(answerArticle.getAttribute("dir")).toBeNull();
    for (const article of [userArticle, answerArticle]) {
      expect(
        article.querySelector("[data-markdown-block]")?.getAttribute("dir"),
      ).toBe("rtl");
    }
  });
});

describe("each Message's own language", () => {
  it("marks an Arabic Message and its Answer as Arabic in the English UI", async () => {
    const { user } = await renderChat();

    await user.type(getComposer(), "اعكس هذا النص{Enter}");
    await waitFor(() => expect(getAnswers()[0]).toContain(ARABIC_ANSWER_END));

    for (const name of ["You", "Answer"]) {
      expect(
        screen
          .getByRole("article", { name })
          .querySelector("[data-markdown-block]")
          ?.getAttribute("lang"),
      ).toBe("ar");
    }
  });

  it("marks an English Message and its Answer as English in the Arabic UI", async () => {
    const { user } = await renderChat("ar");

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      `${QUESTION}{Enter}`,
    );
    await waitFor(() => expect(getTexts("الإجابة")[0]).toContain(ANSWER_END));

    for (const name of ["أنت", "الإجابة"]) {
      expect(
        screen
          .getByRole("article", { name })
          .querySelector("[data-markdown-block]")
          ?.getAttribute("lang"),
      ).toBe("en");
    }
  });

  it("keeps the Tool call card and Sources of an Arabic Answer in the English UI locale", async () => {
    const { user } = await renderChat();

    await user.type(getComposer(), `${REACT_19_PROMPT}{Enter}`);
    const sources = await screen.findByRole("list", { name: "Sources" });

    for (const element of [
      screen.getByRole("button", { name: "Searched 4 sources" }),
      sources,
    ]) {
      const ownLanguage = element.closest("[lang]");
      expect(ownLanguage?.getAttribute("lang")).toBe("en");
      expect(ownLanguage?.getAttribute("dir")).toBe("ltr");
    }
  });

  it("marks the composer's text with its own language as soon as its words make it clear, and an empty composer with the UI's", async () => {
    const { user } = await renderChat();
    const arabic =
      "اعكس هذه الجملة العربية الطويلة بما يكفي لتحديد اتجاهها مباشرة دون انتظار";

    expect(getComposer().getAttribute("lang")).toBe("en");

    // One Arabic word is enough.
    await user.type(getComposer(), "اعكس");
    expect(getComposer().getAttribute("lang")).toBe("ar");

    await user.clear(getComposer());
    await user.type(getComposer(), arabic);
    expect(getComposer().getAttribute("lang")).toBe("ar");

    await user.clear(getComposer());
    expect(getComposer().getAttribute("lang")).toBe("en");
  });
});

const QUESTION = "Explain the quadratic formula";
/** What the card says, with its button, when a request or stream breaks off. */
const OFFLINE_CARD = "You're offline.Retry";
const getRetryButton = () => screen.getByRole("button", { name: "Retry" });
/** Waits for the error, and gives back everything it says. */
const findError = async () => (await screen.findByRole("alert")).textContent;

describe("chat screen when an Answer fails", () => {
  it("shows an error when the request fails at once, and Retry recovers", async () => {
    const { fetch, user } = await renderChat();
    fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await user.type(getComposer(), QUESTION);
    await user.click(getSendButton());

    expect(await findError()).toBe(OFFLINE_CARD);
    expect(document.body.textContent).not.toContain("Failed to fetch");

    await user.click(getRetryButton());

    await waitForAnswers(1);
    expect(getMessages()).toEqual([QUESTION]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  /** The real route turns down `body`, sent in place of the screen's own. */
  const askAndBeTurnedDown = async (body: object) => {
    const chat = await renderChat();
    chat.fetch.mockImplementationOnce((input, init) =>
      chat.server.fetch(input, { ...init, body: JSON.stringify(body) }),
    );

    await chat.user.type(getComposer(), QUESTION);
    await chat.user.click(getSendButton());

    return chat;
  };

  it("shows the error when the route answers 400, and Retry recovers", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { fetch, user } = await askAndBeTurnedDown({});

    expect(await findError()).toMatch(
      /^Something went wrong\.Error ID: [0-9a-f]{8}Retry$/,
    );
    expect((await fetch.mock.results[0]?.value)?.status).toBe(400);
    expect(document.body.textContent).not.toContain("invalid_request");

    await user.click(getRetryButton());

    await waitForAnswers(1);
    expect(getMessages()).toEqual([QUESTION]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("reads the Error code in the body of a refused request", async () => {
    // Live mode, with no key to send.
    const { fetch } = await askAndBeTurnedDown({
      mode: "live",
      provider: "google",
      model: "gemini-3.5-flash-lite",
      effort: "medium",
      messages: [userMessage(QUESTION)],
    });

    expect(await findError()).toBe("Your API key was rejected.Change key");
    expect((await fetch.mock.results[0]?.value)?.status).toBe(401);
  });

  it("keeps the partial text and the unsent text when the stream breaks", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));

    await user.type(getComposer(), QUESTION);
    await user.click(getSendButton());
    await waitFor(() => expect(getAnswers()[0]).toContain("discriminant"));
    await user.type(getComposer(), "My next question");

    server.fail(new TypeError("socket hang up"));

    expect(await findError()).toBe(OFFLINE_CARD);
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
    expect(queryRegenerateButtons()).toEqual([]);

    await user.click(getRetryButton());

    await waitForAnswers(1);
    expect(getMessages()).toEqual([QUESTION]);
    expect(getComposer().value).toBe("My next question");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("retries by keyboard and returns focus to the composer", async () => {
    const { fetch, user } = await renderChat();
    fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await user.type(getComposer(), `${QUESTION}{Enter}`);
    await findError();

    getRetryButton().focus();
    await user.keyboard("{Enter}");

    expect(document.activeElement).toBe(getComposer());
    await waitForAnswers(1);
  });

  it("shows the error and Retry in Arabic", async () => {
    const { fetch, user } = await renderChat("ar");
    fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      "اشرح المعادلة التربيعية",
    );
    await user.click(screen.getByRole("button", { name: "إرسال" }));

    expect(await findError()).toBe("أنت غير متصل بالإنترنت.إعادة المحاولة");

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
      expect(document.querySelector("[aria-busy='true']")?.textContent).toBe(
        "جارٍ البحث عن React 19 new features Actions useActionState docs…",
      ),
    );
    expect(screen.queryByText(/أبرز المميزات/)).toBeNull();

    // Release tool output, hold before text starts to verify done state appears before text.
    server.holdBefore((next) => next.type === "text-start");
    server.release();

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "تم البحث في 4 مصادر" }),
      ).toBeDefined(),
    );
    expect(document.querySelector("[aria-busy='true']")).toBeNull();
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

  it.each([
    [
      "en",
      "Message",
      "Send",
      "Search failed",
      "Couldn't get results from the web.",
    ],
    ["ar", "الرسالة", "إرسال", "فشل البحث", "تعذّر الحصول على نتائج من الويب."],
  ])(
    "shows a failed Tool call in %s, with no technical detail and no Sources",
    async (locale, composerLabel, sendLabel, label, explanation) => {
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
            error: "ETIMEDOUT 10.0.0.7:443",
          },
        ],
      };
      const { user } = await renderChat(locale, {
        chooseAnswer: () => ({ answer: failedAnswer, isExactMatch: true }),
      });

      await user.type(
        screen.getByRole("textbox", { name: composerLabel }),
        "Search for React 19",
      );
      await user.click(screen.getByRole("button", { name: sendLabel }));

      await waitFor(() => expect(screen.getByText(label)).toBeDefined());
      expect(screen.getByText(explanation)).toBeDefined();
      expect(document.body.textContent).not.toContain("ETIMEDOUT");
      // The Answer, the last article, lists no Sources.
      const answer = screen.getAllByRole("article").at(-1)!;
      expect(within(answer).queryByRole("list")).toBeNull();
    },
  );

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
    window.localStorage.setItem(STORAGE_KEY, DEMO_SETTINGS);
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

  it("stops showing a Tool call as running when the stream breaks before its result, and Retry recovers", async () => {
    const { server, user } = await renderChat();
    server.holdBefore((next) => next.type === "tool-output-available");

    await user.type(getComposer(), REACT_19_PROMPT);
    await user.click(getSendButton());
    await waitFor(() =>
      expect(document.querySelector("[aria-busy='true']")?.textContent).toBe(
        "Searching for React 19 new features Actions useActionState docs…",
      ),
    );

    server.fail(new TypeError("socket hang up"));

    expect(await findError()).toBe(OFFLINE_CARD);
    expect(screen.getByText("Search stopped")).toBeDefined();
    expect(document.querySelector("[aria-busy='true']")).toBeNull();

    await user.click(getRetryButton());

    await waitFor(() =>
      expect(screen.getByRole("list", { name: "Sources" })).toBeDefined(),
    );
    expect(
      screen.getByRole("button", { name: "Searched 4 sources" }),
    ).toBeDefined();
    expect(screen.queryByText("Search stopped")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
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
      expect(screen.getByText(/Here is what I found/)).toBeDefined(),
    );

    const intro = screen.getByText("First I will check the docs.");
    const toolLabel = screen.getByRole("button", {
      name: "Searched 1 source",
    });
    const outro = screen.getByText(/Here is what I found/);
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
