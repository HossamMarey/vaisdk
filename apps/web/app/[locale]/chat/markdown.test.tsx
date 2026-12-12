// @vitest-environment jsdom
/** Answers as formatted Markdown, streamed by the real chat route. */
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
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { STARTER_PROMPTS } from "@sahm/shared";
import { LONG_ANSWER, type ScriptedAnswer } from "@sahm/shared/demo";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

/** Highlighting is compiled on first use, which costs seconds in jsdom. */
const highlighting = vi.hoisted(() => ({ isOff: false }));

vi.mock("@/lib/shiki.lib", async (importOriginal) => {
  const shiki = await importOriginal<typeof import("@/lib/shiki.lib")>();

  return {
    ...shiki,
    highlightCode: (...args: Parameters<typeof shiki.highlightCode>) =>
      highlighting.isOff ? Promise.resolve(null) : shiki.highlightCode(...args),
  };
});

const LABELS = {
  en: { composer: "Message", answer: "Answer", send: "Send" },
  ar: { composer: "الرسالة", answer: "الإجابة", send: "إرسال" },
};

type Options = Parameters<typeof createChatTestServer>[0];

const openChat = async (options?: Options, locale: "en" | "ar" = "en") => {
  const server = createChatTestServer(options);
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));
  const user = userEvent.setup();
  /** Pasted, not typed: a draft redraws the screen at every keystroke. */
  const ask = async (text: string) => {
    await user.click(
      screen.getByRole("textbox", { name: LABELS[locale].composer }),
    );
    await user.paste(text);
    await user.keyboard("{Enter}");
  };
  const getAnswer = () =>
    screen.getByRole("article", { name: LABELS[locale].answer });
  /**
   * Waits for the whole Answer: Copy is offered once it has ended. It's found
   * by its label because the wait looks again at every token, and a query by
   * role works out the role of every element on the page each time.
   */
  const waitForEnd = () =>
    screen.findByLabelText(
      locale === "en" ? "Copy" : "نسخ",
      {},
      { timeout: 10_000 },
    );

  return { server, user, ask, getAnswer, waitForEnd };
};

/** Answers every Message with these steps. */
const answering = (...steps: ScriptedAnswer["steps"]): Options => ({
  chooseAnswer: () => ({
    answer: {
      id: "test-answer",
      language: "en",
      prompt: "Go",
      keywords: ["go"],
      steps,
    },
    isExactMatch: true,
  }),
});

const answeringText = (text: string) => answering({ type: "text", text });

const textsOf = (element: Element, selector: string) =>
  Array.from(element.querySelectorAll(selector), (found) => found.textContent);

/** The text of the Live block, if there is one. */
const getLiveTexts = () =>
  Array.from(
    document.querySelectorAll("[data-live]"),
    (block) => block.textContent,
  );

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  highlighting.isOff = false;
});

describe("a formatted Answer", () => {
  it("shows headings, a table, code and lists, with no raw markers", async () => {
    const { ask, getAnswer, waitForEnd } = await openChat();

    await ask(STARTER_PROMPTS.reactComponents);
    await waitForEnd();
    const answer = within(getAnswer());

    expect(
      answer.getByRole("heading", { level: 3, name: "Code example" }),
    ).toBeDefined();
    expect(answer.getByRole("table")).toBeDefined();
    expect(answer.getAllByRole("list").length).toBeGreaterThanOrEqual(2);
    expect(textsOf(getAnswer(), "pre")).toHaveLength(2);
    expect(textsOf(getAnswer(), "strong")).toContain("Server Components");
    expect(
      answer.getByRole("link", { name: "Server Components" }),
    ).toBeDefined();
    expect(getAnswer().textContent).not.toMatch(/\*\*|##|```|\]\(|\| ---/);
  });

  it("formats the long Answer all the way through", async () => {
    // Its code is highlighted in the "code blocks" tests.
    highlighting.isOff = true;
    const { ask, getAnswer, waitForEnd } = await openChat({
      chooseAnswer: () => ({ answer: LONG_ANSWER, isExactMatch: true }),
    });

    await ask("Go");
    await waitForEnd();

    expect(
      within(getAnswer()).getByRole("heading", {
        level: 2,
        name: "Building a chat interface that stays fast while it streams",
      }),
    ).toBeDefined();
    expect(textsOf(getAnswer(), "h3")).toContain("A checklist");
    expect(getAnswer().querySelectorAll("table:not(.sr-only)")).toHaveLength(2);
    expect(getAnswer().querySelector("blockquote")?.textContent).toContain(
      "A good streaming interface is one nobody notices.",
    );
    expect(
      Array.from(
        getAnswer().querySelectorAll("p"),
        (p) => p.textContent,
      ).join(),
    ).not.toMatch(/\*\*|```/);
  }, 30_000);

  it("keeps headings below the page's own title", async () => {
    const { ask, waitForEnd } = await openChat(answeringText("# Big news"));

    await ask("Go");
    await waitForEnd();

    expect(
      screen
        .getAllByRole("heading", { level: 1 })
        .map((heading) => heading.textContent),
    ).toEqual(["Sahm"]);
    expect(
      screen.getByRole("heading", { level: 2, name: "Big news" }),
    ).toBeDefined();
  });

  it("shows raw HTML as text and loads no image", async () => {
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText(
        [
          '<img src="https://tracker.test/pixel" onerror="alert(1)">',
          "![A chart](https://tracker.test/chart.png)",
        ].join("\n\n"),
      ),
    );

    await ask("Go");
    await waitForEnd();

    expect(getAnswer().querySelector("img")).toBeNull();
    expect(getAnswer().textContent).toContain(
      '<img src="https://tracker.test/pixel" onerror="alert(1)">',
    );
    const link = within(getAnswer()).getByRole("link", { name: "A chart" });
    expect(link.getAttribute("href")).toBe("https://tracker.test/chart.png");
  });

  it("makes only safe links clickable, in a new tab with no opener", async () => {
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText(
        "[Safe](https://example.com), [mail](mailto:a@example.com) and [unsafe](javascript:alert(1)).",
      ),
    );

    await ask("Go");
    await waitForEnd();
    const links = within(getAnswer()).getAllByRole("link");

    expect(links.map((link) => link.textContent)).toEqual(["Safe", "mail"]);
    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    }
    expect(getAnswer().textContent).toContain("and unsafe.");
  });
});

describe("math in an Answer", () => {
  it("draws the quadratic formula's Scripted answer, with no raw `$`", async () => {
    const { ask, getAnswer, waitForEnd } = await openChat();

    await ask(STARTER_PROMPTS.quadraticFormula);
    await waitForEnd();
    const answer = getAnswer();

    expect(answer.querySelectorAll('[data-math="display"] math').length).toBe(
      3,
    );
    expect(answer.querySelector("table math")).not.toBeNull();
    expect(answer.querySelector("h3 math")).not.toBeNull();
    expect(answer.textContent).not.toContain("$");
    // Broken math would show as code.
    expect(answer.querySelector("code")).toBeNull();
  }, 30_000);

  it.each(["en", "ar"] as const)(
    "runs left to right inside an Arabic Answer in the %s UI",
    async (locale) => {
      const { ask, getAnswer, waitForEnd } = await openChat(
        answeringText("الحل هو $x = 3$ دائما.\n\n$$\nx^2 = 9\n$$"),
        locale,
      );

      await ask("Go");
      await waitForEnd();
      const islands = getAnswer().querySelectorAll("[data-math]");

      expect(
        getAnswer()
          .querySelector("[data-markdown-block]")
          ?.getAttribute("lang"),
      ).toBe("ar");
      expect(islands).toHaveLength(2);
      for (const island of islands) {
        expect(island.getAttribute("dir")).toBe("ltr");
        expect(island.getAttribute("lang")).toBe("en");
      }
    },
  );
});

describe("a formatted Answer's direction", () => {
  const ARABIC = [
    "استخدم `Intl.Segmenter` هنا.",
    "- أول\n- ثان",
    "> اقتباس",
    "| النص | العدد |\n| --- | --- |\n| أ | 1 |",
    "```ts\nconst a = 1;\n```",
  ].join("\n\n");

  it.each(["en", "ar"] as const)(
    "runs an Arabic Answer's lists, quotes and tables right to left in the %s UI",
    async (locale) => {
      const { ask, getAnswer, waitForEnd } = await openChat(
        answeringText(ARABIC),
        locale,
      );

      await ask("Go");
      await waitForEnd();

      // They take their Block's direction, so none sets its own.
      for (const selector of ["ul", "blockquote", "table"]) {
        const element = getAnswer().querySelector(selector);
        const block = element?.closest("[data-markdown-block]");

        expect(element).not.toBeNull();
        expect(element?.closest("[dir]")).toBe(block);
        expect(block?.getAttribute("dir")).toBe("rtl");
        expect(block?.getAttribute("lang")).toBe("ar");
      }
    },
  );

  it.each([
    ["inline code", "p code"],
    ["a code block", "pre"],
  ])("keeps %s left to right, isolated from the sentence", async (_, code) => {
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText(ARABIC),
    );

    await ask("Go");
    await waitForEnd();
    const element = getAnswer().querySelector(code);

    expect(element?.getAttribute("dir")).toBe("ltr");
    expect(element?.getAttribute("lang")).toBe("en");
  });
});

describe("the Live block on the chat screen", () => {
  const SEARCHED = answering(
    { type: "text", text: "Looking.\n\nSearching the web now." },
    {
      type: "tool-call",
      toolName: "webSearch",
      input: { query: "streaming" },
      result: { sources: [] },
    },
    { type: "text", text: "Found it.\n\nHere is the detail." },
  );

  it("is the last Block of the text that is still arriving", async () => {
    const { server, ask, waitForEnd } = await openChat(SEARCHED);
    server.holdBefore((_, sentText) => sentText.includes("Searching"));

    await ask("Go");

    await waitFor(() => expect(getLiveTexts()).toEqual(["Searching"]));

    server.release();
    await waitForEnd();

    expect(getLiveTexts()).toEqual([]);
  });

  it("is gone while a Tool call runs, and comes back with the text after it", async () => {
    const { server, ask, waitForEnd } = await openChat(SEARCHED);
    server.holdBefore((next) => next.type === "tool-output-available");

    await ask("Go");

    await waitFor(() =>
      expect(document.querySelector("[aria-busy='true']")?.textContent).toBe(
        "Searching for streaming…",
      ),
    );
    expect(getLiveTexts()).toEqual([]);

    server.holdBefore((_, sentText) => sentText.includes("detail"));
    server.release();

    await waitFor(() => expect(getLiveTexts()).toEqual(["Here is the detail"]));

    server.release();
    await waitForEnd();
  });

  it("becomes final on Stop", async () => {
    const { server, user, ask, getAnswer, waitForEnd } =
      await openChat(SEARCHED);
    server.holdBefore((_, sentText) => sentText.includes("Searching"));

    await ask("Go");
    await waitFor(() => expect(getLiveTexts()).toEqual(["Searching"]));
    await user.click(screen.getByRole("button", { name: "Stop" }));
    await waitForEnd();

    expect(getLiveTexts()).toEqual([]);
    expect(getAnswer().textContent).toContain("Searching");
  });

  it("becomes final when the stream fails", async () => {
    const { server, ask, getAnswer } = await openChat(SEARCHED);
    server.holdBefore((_, sentText) => sentText.includes("Searching"));

    await ask("Go");
    await waitFor(() => expect(getLiveTexts()).toEqual(["Searching"]));
    server.fail(new TypeError("socket hang up"));
    await screen.findByRole("alert");

    expect(getLiveTexts()).toEqual([]);
    expect(getAnswer().textContent).toContain("Searching");
  });
});

describe("copying a formatted Answer", () => {
  it("gives its Markdown as written", async () => {
    const text =
      "## Title\n\nSome **bold** and `code`.\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n<br>";
    const { user, ask, waitForEnd } = await openChat(answeringText(text));

    await ask("Go");
    await user.click(await waitForEnd());

    expect(await navigator.clipboard.readText()).toBe(text);
  });
});

describe("tables in a formatted Answer", () => {
  const TABLE = "| Name | Score |\n| --- | --- |\n| Ada | 10 |\n| Grace | 9 |";

  it("shows the copy button once final and copies that table's Markdown", async () => {
    const { server, user, ask, getAnswer, waitForEnd } = await openChat(
      answeringText(`Intro\n\n${TABLE}\n\nOutro`),
    );
    server.holdBefore((_, sentText) => sentText.includes("Grace"));

    await ask("Go");
    await waitFor(() =>
      expect(getAnswer().querySelector("table")).not.toBeNull(),
    );

    expect(
      within(getAnswer()).queryByRole("button", { name: "Copy table" }),
    ).toBeNull();

    server.release();
    await waitForEnd();

    const copyTable = within(getAnswer()).getByRole("button", {
      name: "Copy table",
    });

    await user.click(copyTable);

    expect(await navigator.clipboard.readText()).toBe(TABLE);
  });

  it("copies a table's own Markdown when it sits in a quote or a list", async () => {
    const quoteTable = "| Metric | Value |\n| --- | --- |\n| Latency | 12ms |";
    const listTable = "| Step | Status |\n| --- | --- |\n| Build | Done |";
    const markdown = [
      "> Summary:",
      ">",
      ...quoteTable.split("\n").map((line) => `> ${line}`),
      "",
      "- Checklist:",
      "",
      ...listTable.split("\n").map((line) => `  ${line}`),
    ].join("\n");
    const { user, ask, getAnswer, waitForEnd } = await openChat(
      answeringText(markdown),
    );

    await ask("Go");
    await waitForEnd();

    const [quoteButton, listButton] = within(getAnswer()).getAllByRole(
      "button",
      {
        name: "Copy table",
      },
    );

    expect(quoteButton).toBeDefined();
    expect(listButton).toBeDefined();

    if (quoteButton) {
      await user.click(quoteButton);
      expect(await navigator.clipboard.readText()).toBe(quoteTable);
    }
    if (listButton) {
      await user.click(listButton);
      expect(await navigator.clipboard.readText()).toBe(listTable);
    }
  });

  it("wraps the table in a keyboard-reachable scroll region", async () => {
    const { ask, getAnswer, waitForEnd } = await openChat(answeringText(TABLE));

    await ask("Go");
    await waitForEnd();

    const region = within(getAnswer()).getByRole("region", {
      name: "Scrollable table",
    });

    expect(region.getAttribute("tabindex")).toBe("0");
    expect(region.className).toContain("overflow-x-auto");
    expect(within(region).getByRole("table")).toBeDefined();
  });

  it("labels the copy button and scroll region in Arabic and keeps columns RTL", async () => {
    const arabicTable = "| الاسم | الدرجة |\n| --- | --- |\n| سارة | 10 |";
    const { user, ask, getAnswer, waitForEnd } = await openChat(
      answeringText(arabicTable),
      "ar",
    );

    await ask("ابدأ");
    await waitForEnd();

    const region = within(getAnswer()).getByRole("region", {
      name: "جدول قابل للتمرير",
    });
    const table = within(region).getByRole("table");

    // Inherits RTL from its Arabic Block instead of overriding direction.
    const block = table.closest("[data-markdown-block]");

    expect(table.closest("[dir]")).toBe(block);
    expect(block?.getAttribute("dir")).toBe("rtl");
    expect(block?.getAttribute("lang")).toBe("ar");

    const copyTable = within(getAnswer()).getByRole("button", {
      name: "نسخ الجدول",
    });

    await user.click(copyTable);
    expect(await navigator.clipboard.readText()).toBe(arabicTable);
  });

  it("keeps column alignment written in the Markdown", async () => {
    const aligned = [
      "| Left | Center | Right | Default |",
      "| :--- | :---: | ---: | --- |",
      "| a | b | c | d |",
    ].join("\n");
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText(aligned),
    );

    await ask("Go");
    await waitForEnd();

    const headers = Array.from(getAnswer().querySelectorAll("th"));
    const cells = Array.from(getAnswer().querySelectorAll("td"));

    expect(headers.map((cell) => cell.style.textAlign)).toEqual([
      "left",
      "center",
      "right",
      "",
    ]);
    expect(cells.map((cell) => cell.style.textAlign)).toEqual([
      "left",
      "center",
      "right",
      "",
    ]);
  });
});

describe("citations in an Answer", () => {
  it.each([
    ["en", "Source"],
    ["ar", "المصدر"],
  ] as const)(
    "shows numbered, isolated chips for the React 19 Scripted answer in %s",
    async (locale, prefix) => {
      const { ask, getAnswer, waitForEnd } = await openChat(undefined, locale);

      await ask(STARTER_PROMPTS.react19Features);
      await waitForEnd();
      const answer = within(getAnswer());

      const chips1 = answer.getAllByRole("link", {
        name: `${prefix} 1: React v19 – React`,
      });
      const chips2 = answer.getAllByRole("link", {
        name: `${prefix} 2: useActionState – React`,
      });
      const chips3 = answer.getAllByRole("link", {
        name: `${prefix} 3: use – React`,
      });
      const chips4 = answer.getAllByRole("link", {
        name: `${prefix} 4: useOptimistic – React`,
      });

      expect(chips1.length).toBeGreaterThanOrEqual(4);
      expect(chips2.length).toBeGreaterThanOrEqual(2);
      expect(chips3.length).toBeGreaterThanOrEqual(2);
      expect(chips4).toHaveLength(1);

      expect(chips1[0]?.textContent).toBe("1");
      expect(chips2[0]?.textContent).toBe("2");
      expect(chips3[0]?.textContent).toBe("3");
      expect(chips4[0]?.textContent).toBe("4");

      expect(chips1[0]?.getAttribute("href")).toBe(
        "https://react.dev/blog/2024/12/05/react-19",
      );
      expect(chips1[0]?.getAttribute("target")).toBe("_blank");
      expect(chips1[0]?.getAttribute("rel")).toBe("noopener noreferrer");
      expect(chips1[0]?.closest("bdi")).not.toBeNull();
      expect(getAnswer().textContent).not.toMatch(/\[[1-4]\]/);
    },
  );

  it("shows the Source details on hover and focus, and closes with Escape", async () => {
    const { user, ask, getAnswer, waitForEnd } = await openChat();

    await ask(STARTER_PROMPTS.react19Features);
    await waitForEnd();

    const chip2 = within(getAnswer()).getAllByRole("link", {
      name: "Source 2: useActionState – React",
    })[0]!;

    await user.hover(chip2);
    expect(
      await screen.findByText(/useActionState is a React Hook/),
    ).toBeDefined();
    expect(screen.getAllByText("react.dev").length).toBeGreaterThanOrEqual(1);

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByText(/useActionState is a React Hook/)).toBeNull(),
    );

    // Fake timers: Escape must beat any open or close delay, then outlast it.
    vi.useFakeTimers();
    const queryDetails = () =>
      screen.queryByText(/useActionState is a React Hook/);
    const passDelays = () => act(() => vi.advanceTimersByTime(1_000));

    act(() => chip2.focus());
    expect(queryDetails()).not.toBeNull();
    fireEvent.keyDown(chip2, { key: "Escape" });
    passDelays();
    expect(queryDetails()).toBeNull();

    // Leaving the chip and coming straight back keeps the card open.
    act(() => chip2.blur());
    act(() => chip2.focus());
    act(() => chip2.blur());
    act(() => chip2.focus());
    passDelays();
    expect(queryDetails()).not.toBeNull();
  });

  it("keeps markers without a matching Source as plain text", async () => {
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText("No sources here [1] or [2]."),
    );

    await ask("Go");
    await waitForEnd();

    expect(within(getAnswer()).queryAllByRole("link")).toEqual([]);
    expect(getAnswer().textContent).toContain("No sources here [1] or [2].");
  });

  it("keeps markers in code and links as text, and splits adjacent [1][2] into two chips", async () => {
    const { ask, getAnswer, waitForEnd } = await openChat(
      answering(
        {
          type: "tool-call",
          toolName: "webSearch",
          input: { query: "test" },
          result: {
            sources: [
              {
                title: "First Doc",
                url: "https://first.test/a",
                snippet: "First snippet",
              },
              {
                title: "Second Doc",
                url: "https://second.test/b",
                snippet: "Second snippet",
              },
            ],
          },
        },
        {
          type: "text",
          text: "Both [1][2], missing [3], code `a[1]` and [link [2]](https://example.com).",
        },
      ),
    );

    await ask("Go");
    await waitForEnd();
    const answer = within(getAnswer());

    expect(
      answer.getByRole("link", { name: "Source 1: First Doc" }).textContent,
    ).toBe("1");
    expect(
      answer.getByRole("link", { name: "Source 2: Second Doc" }).textContent,
    ).toBe("2");
    expect(getAnswer().textContent).toContain("missing [3]");
    expect(getAnswer().querySelector("code")?.textContent).toBe("a[1]");
    expect(answer.getByRole("link", { name: "link [2]" })).toBeDefined();
  });
});

describe("code blocks", () => {
  it("shows plain code before its fence closes, then highlights it with Brand tokens", async () => {
    const { server, ask, getAnswer, waitForEnd } = await openChat(
      answeringText("```ts\nconst answer = 42;\n```"),
    );
    server.holdBefore((_, sentText) => sentText.includes("const answer = 42;"));

    await ask("Go");

    await waitFor(() =>
      expect(getAnswer().querySelector("pre")?.textContent).toContain(
        "const answer = 42;",
      ),
    );
    // Language header is shown and code is still plain (no highlighted spans).
    expect(within(getAnswer()).getByText("ts")).toBeDefined();
    expect(getAnswer().querySelector("pre span[style]")).toBeNull();

    server.release();
    await waitForEnd();

    // Once the fence closes, Shiki highlights using Sahm's Brand token variables.
    await waitFor(() => {
      const styledSpans = Array.from(
        getAnswer().querySelectorAll("pre span[style]"),
      );
      expect(styledSpans.length).toBeGreaterThan(0);
      expect(
        styledSpans.some((span) =>
          span.getAttribute("style")?.includes("var(--color-syntax-"),
        ),
      ).toBe(true);
    });
    expect(getAnswer().querySelector("pre")?.textContent).toBe(
      "const answer = 42;",
    );
  });

  it("highlights quoted code once its fence closes, while the quote streams on", async () => {
    const { server, ask, getAnswer } = await openChat(
      answeringText("> ```ts\n> const answer = 42;\n> ```\n> That was it."),
    );
    server.holdBefore((_, sentText) => sentText.includes("That"));

    await ask("Go");

    await waitFor(() =>
      expect(getAnswer().querySelector("pre span[style]")).not.toBeNull(),
    );
    server.release();
  });

  it("leaves the code Stop cut off plain, and highlights the finished one before it", async () => {
    const { server, user, ask, getAnswer, waitForEnd } = await openChat(
      answeringText(
        "- ~~~ts\n  const first = 1;\n  ~~~\n- ~~~ts\n  const second = 2;\n  ~~~",
      ),
    );
    server.holdBefore((_, sentText) => sentText.includes("const second"));

    await ask("Go");
    await waitFor(() =>
      expect(getAnswer().querySelectorAll("pre")).toHaveLength(2),
    );
    await user.click(screen.getByRole("button", { name: "Stop" }));
    await waitForEnd();

    const [finished, cutOff] = getAnswer().querySelectorAll("pre");
    await waitFor(() =>
      expect(finished?.querySelector("span[style]")).not.toBeNull(),
    );
    expect(cutOff?.querySelector("span[style]")).toBeNull();
  });

  it("shows an unknown language as plain code", async () => {
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText("```madeuplang\nhello world\n```"),
    );

    await ask("Go");
    await waitForEnd();

    expect(within(getAnswer()).getByText("madeuplang")).toBeDefined();
    expect(getAnswer().querySelector("pre")?.textContent).toBe("hello world");
    expect(getAnswer().querySelector("pre span[style]")).toBeNull();
  });

  it("copies code without its fence", async () => {
    const { user, ask, getAnswer, waitForEnd } = await openChat(
      answeringText('```ts\nconst greeting = "hi";\n```'),
    );

    await ask("Go");
    await waitForEnd();

    await user.click(
      within(getAnswer()).getByRole("button", { name: "Copy code" }),
    );

    expect(await navigator.clipboard.readText()).toBe('const greeting = "hi";');
    expect(
      within(getAnswer()).getByRole("button", { name: "Code copied" }),
    ).toBeDefined();
  });

  it("toggles wrapping long lines on and off", async () => {
    const { user, ask, getAnswer, waitForEnd } = await openChat(
      answeringText('```ts\nconst line = "very long line";\n```'),
    );

    await ask("Go");
    await waitForEnd();

    const pre = getAnswer().querySelector("pre");
    const wrapButton = within(getAnswer()).getByRole("button", {
      name: "Wrap lines",
    });

    expect(wrapButton.getAttribute("aria-pressed")).toBe("false");
    expect(pre?.className).toContain("whitespace-pre");
    expect(pre?.className).not.toContain("whitespace-pre-wrap");

    await user.click(wrapButton);
    expect(wrapButton.getAttribute("aria-pressed")).toBe("true");
    expect(pre?.className).toContain("whitespace-pre-wrap");

    await user.click(wrapButton);
    expect(wrapButton.getAttribute("aria-pressed")).toBe("false");
    expect(pre?.className).not.toContain("whitespace-pre-wrap");
  });

  it("keeps code LTR inside an Arabic Message while showing Arabic header labels", async () => {
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText("مثال بسيط:\n\n```\nplain text\n```"),
      "ar",
    );

    await ask("ابدأ");
    await waitForEnd();

    const answer = within(getAnswer());
    const copyButton = answer.getByRole("button", { name: "نسخ الشيفرة" });
    const wrapButton = answer.getByRole("button", { name: "التفاف الأسطر" });
    const plainLabel = answer.getByText("نص عادي");
    const pre = getAnswer().querySelector("pre");

    expect(copyButton.closest("[dir]")?.getAttribute("dir")).toBe("rtl");
    expect(copyButton.closest("[lang]")?.getAttribute("lang")).toBe("ar");
    expect(wrapButton.closest("[dir]")?.getAttribute("dir")).toBe("rtl");
    expect(plainLabel.closest("[lang]")?.getAttribute("lang")).toBe("ar");
    expect(pre?.getAttribute("dir")).toBe("ltr");
    expect(pre?.getAttribute("lang")).toBe("en");
    expect(pre?.getAttribute("tabindex")).toBe("0");
    // No English words left in the Arabic code block header.
    const header = copyButton.closest("[data-slot='code-block-header']");
    expect(header?.textContent).not.toMatch(/[A-Za-z]/);
  });
});
