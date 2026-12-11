// @vitest-environment jsdom
/** Finding text in the Conversation, from the chat screen. */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ChatMessage } from "@sahm/shared";

import { ChatScreen } from "@/modules/chat";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import { saveDemoSettings } from "./saved-settings";

// jsdom can't draw diagrams.
vi.mock("mermaid", () => ({
  default: {
    initialize: vi.fn(),
    render: async () => ({ svg: "<svg><text>needle</text></svg>" }),
  },
}));

/**
 * Stands in for the CSS Custom Highlight API, which jsdom doesn't have, and
 * gives the text under each of the two highlights.
 */
const stubHighlights = () => {
  const highlights = new Map<string, Set<Range>>();
  vi.stubGlobal(
    "Highlight",
    class extends Set<Range> {
      priority = 0;
    },
  );
  vi.stubGlobal("CSS", { highlights, supports: () => false });
  const read = (name: string) => [...(highlights.get(name) ?? [])].map(String);

  return {
    getMatches: () => read("find-match"),
    getCurrent: () => read("find-current"),
  };
};

const say = (id: string, role: "user" | "assistant", text: string) =>
  ({ id, role, parts: [{ type: "text", text }] }) satisfies ChatMessage;

const CONVERSATION: ChatMessage[] = [
  say("question", "user", "How do streams work?"),
  say("answer", "assistant", "A stream sends data in pieces.\n\nStreams end."),
];

const openChat = (messages = CONVERSATION) => {
  render(<ChatScreen locale="en" initialMessages={messages} />);

  return userEvent.setup();
};

type User = ReturnType<typeof openChat>;

const getBox = () =>
  screen.getByRole<HTMLInputElement>("textbox", {
    name: "Find in conversation",
  });
const queryBox = () =>
  screen.queryByRole("textbox", { name: "Find in conversation" });
const getCount = () =>
  screen.getByRole("search").querySelector("[role=status]")!.textContent;

const openFind = async (user: User) => {
  await user.click(
    screen.getByRole("button", { name: "Find in conversation" }),
  );
};

/** Opens find, types, and waits for the count to say `count`. */
const find = async (user: User, query: string, count: string) => {
  if (!queryBox()) {
    await openFind(user);
  }
  await user.clear(getBox());
  await user.type(getBox(), query);
  await waitFor(() => expect(getCount()).toBe(count));
};

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("finding in the Conversation", () => {
  it("counts the matches in every Message, and moves among them, wrapping around", async () => {
    const user = openChat();

    await find(user, "stream", "1 of 3");

    await user.keyboard("{Enter}");
    expect(getCount()).toBe("2 of 3");
    await user.keyboard("{Enter}{Enter}");
    expect(getCount()).toBe("1 of 3");
    await user.keyboard("{Shift>}{Enter}{/Shift}");
    expect(getCount()).toBe("3 of 3");

    await user.click(screen.getByRole("button", { name: "Next match" }));
    expect(getCount()).toBe("1 of 3");
    await user.click(screen.getByRole("button", { name: "Previous match" }));
    expect(getCount()).toBe("3 of 3");
  });

  it("says when nothing matches", async () => {
    const user = openChat();

    await find(user, "pigeon", "No matches");
  });
});

describe("finding while an Answer streams", () => {
  const TEXT = [
    "One needle, two needle.",
    "Bravo holds here.",
    "Three needle, four needle.",
  ].join("\n\n");

  it("updates the count, and keeps the current match", async () => {
    const server = createChatTestServer({
      chooseAnswer: () => ({
        answer: {
          id: "test-answer",
          language: "en",
          prompt: "Go",
          keywords: ["go"],
          steps: [{ type: "text", text: TEXT }],
        },
        isExactMatch: true,
      }),
    });
    vi.stubGlobal("fetch", server.fetch);
    const highlights = stubHighlights();
    const user = openChat([]);
    server.holdBefore((_, sentText) => sentText.includes("Bravo"));
    await user.type(
      screen.getByRole("textbox", { name: "Message" }),
      "Go{Enter}",
    );
    await screen.findByText(/Bravo/);

    await find(user, "needle", "1 of 2");
    await user.keyboard("{Enter}");
    expect(getCount()).toBe("2 of 2");

    server.release();

    await waitFor(() => expect(getCount()).toBe("2 of 4"));
    await waitFor(() => expect(highlights.getMatches()).toHaveLength(4));
    expect(highlights.getCurrent()).toEqual(["needle"]);
    await user.keyboard("{Enter}");
    expect(getCount()).toBe("3 of 4");
  });
});

describe("how find compares text", () => {
  it("ignores case, and accents on Latin letters", async () => {
    const user = openChat([say("answer", "assistant", "CAFÉ, Café and cafe.")]);

    await find(user, "cafe", "1 of 3");
    await find(user, "Café", "1 of 3");
  });

  it.each([
    ["without diacritics, in text that has them", "محمد", "1 of 3"],
    ["with diacritics", "مُحَمَّد", "1 of 3"],
    ["with tatweel", "محـــمد", "1 of 3"],
  ])("finds Arabic typed %s", async (_, query, count) => {
    const user = openChat([
      say("answer", "assistant", "مُحَمَّدٌ ثم محمد ثم محـمـد."),
    ]);

    await find(user, query, count);
  });

  it("takes every form of alef for the same letter", async () => {
    const user = openChat([
      say("answer", "assistant", "أحمد وإحمد وآحمد وٱحمد واحمد"),
    ]);

    await find(user, "احمد", "1 of 5");
    await find(user, "أحمد", "1 of 5");
  });

  it("keeps hamza on other letters", async () => {
    const user = openChat([say("answer", "assistant", "سؤال وسوال")]);

    await find(user, "سؤال", "1 of 1");
  });

  it("finds words across formatting, but not across Blocks", async () => {
    const user = openChat([
      say(
        "answer",
        "assistant",
        "A **bold** [claim](https://example.com) `here`\nand there.\n\nNext paragraph.\n\n- one\n- two",
      ),
    ]);

    await find(user, "bold claim here and", "1 of 1");
    await find(user, "there. Next", "No matches");
    await find(user, "one two", "No matches");
  });
});

describe("what find searches", () => {
  const answer: ChatMessage = {
    id: "answer",
    role: "assistant",
    parts: [
      { type: "reasoning", text: "needle in Reasoning", state: "done" },
      {
        type: "tool-webSearch",
        toolCallId: "search",
        state: "output-available",
        input: { query: "needle in a Tool call" },
        output: {
          sources: [
            {
              title: "needle in a Source",
              url: "https://example.com/needle-address",
              snippet: "needle in a snippet",
            },
          ],
        },
      },
      {
        type: "source-url",
        sourceId: "source",
        url: "https://example.com/needle-address",
        title: "needle in the sources list",
      },
      {
        type: "text",
        text: [
          "A needle in text [1], and [a link](https://example.com/needle).",
          "| needle in a table |\n| --- |\n| cell |",
          "```js\nconst needle = 1;\n```",
          "$needle_{math}$",
          "$$\nneedle\n$$",
          "$\\needle$",
          "```mermaid\ngraph TD\n  needle --> b\n```",
          '```chart\n{ "needle": true }\n```',
        ].join("\n\n"),
      },
    ],
  };

  it("searches text, tables and code, and nothing else", async () => {
    const user = openChat([answer]);

    await find(user, "needle", "1 of 3");
    // The Citation's number isn't text either.
    await find(user, "[[1]", "No matches");
  });

  it("highlights exactly what it counts", async () => {
    const highlights = stubHighlights();
    const user = openChat([answer]);
    // The diagram is drawn a moment later.
    await screen.findByRole("figure", { name: "Diagram" });

    await find(user, "needle", "1 of 3");

    await waitFor(() =>
      expect(highlights.getMatches()).toEqual(["needle", "needle", "needle"]),
    );
    expect(highlights.getCurrent()).toEqual(["needle"]);
  });

  it("leaves the page's own words out of the highlights too", async () => {
    const highlights = stubHighlights();
    const user = openChat([answer]);

    // A code block's language and buttons.
    await find(user, "js", "No matches");
    await find(user, "wrap", "No matches");

    await waitFor(() => expect(highlights.getMatches()).toEqual([]));
  });

  it("highlights a word across formatting, with its diacritics", async () => {
    const highlights = stubHighlights();
    const user = openChat([say("answer", "assistant", "قال **مُحَ**مَّدٌ ثم مضى.")]);

    await find(user, "محمد", "1 of 1");

    await waitFor(() => expect(highlights.getCurrent()).toEqual(["مُحَمَّدٌ"]));
  });

  it("takes the highlights away when it closes", async () => {
    const highlights = stubHighlights();
    const user = openChat();
    await find(user, "stream", "1 of 3");
    await waitFor(() => expect(highlights.getMatches()).toHaveLength(3));

    await user.keyboard("{Escape}");

    expect(highlights.getMatches()).toEqual([]);
    expect(highlights.getCurrent()).toEqual([]);
  });
});

describe("opening and closing find", () => {
  const getComposer = () => screen.getByRole("textbox", { name: "Message" });
  /** Presses a key, and says whether the browser was left to act on it. */
  const press = (init: KeyboardEventInit) =>
    fireEvent.keyDown(document.activeElement!, init);

  it("opens with Ctrl+F, and Esc closes it and returns focus", async () => {
    const user = openChat();
    await user.click(getComposer());

    await user.keyboard("{Control>}f{/Control}");

    expect(document.activeElement).toBe(getBox());

    await user.keyboard("{Escape}");

    expect(queryBox()).toBeNull();
    expect(document.activeElement).toBe(getComposer());
  });

  it("returns focus to the header button when that opened it", async () => {
    const user = openChat();

    await openFind(user);
    await user.click(screen.getByRole("button", { name: "Close find" }));

    expect(queryBox()).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Find in conversation" }),
    );
  });

  it("opens with the same key on an Arabic keyboard layout", () => {
    openChat();

    press({ key: "ب", code: "KeyF", ctrlKey: true });

    expect(queryBox()).not.toBeNull();
  });

  it("leaves another Latin letter on that key alone", () => {
    openChat();

    // Dvorak, where the key marked F types a "u".
    press({ key: "u", code: "KeyF", ctrlKey: true });

    expect(queryBox()).toBeNull();
  });

  it("opens the browser's own find when pressed again in the find box", async () => {
    const user = openChat();
    await openFind(user);

    const isLeftToBrowser = press({ key: "f", code: "KeyF", ctrlKey: true });

    expect(isLeftToBrowser).toBe(true);
  });

  it("goes back to the find box when pressed elsewhere", async () => {
    const user = openChat();
    await openFind(user);
    await user.click(getComposer());

    const isLeftToBrowser = press({ key: "f", code: "KeyF", ctrlKey: true });

    expect(isLeftToBrowser).toBe(false);
    await waitFor(() => expect(document.activeElement).toBe(getBox()));
  });

  it("is off while a dialog is open", async () => {
    const user = openChat();
    await user.click(screen.getByRole("button", { name: "AI settings" }));

    const isLeftToBrowser = press({ key: "f", code: "KeyF", ctrlKey: true });

    expect(isLeftToBrowser).toBe(true);
    expect(queryBox()).toBeNull();
  });

  it("doesn't close or move on while an input method is composing", async () => {
    const user = openChat();
    await find(user, "stream", "1 of 3");

    press({ key: "Enter", isComposing: true });
    press({ key: "Enter", keyCode: 229 });
    press({ key: "Escape", isComposing: true });

    expect(getCount()).toBe("1 of 3");
  });

  it("is in Arabic in the Arabic UI", async () => {
    render(<ChatScreen locale="ar" initialMessages={CONVERSATION} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "البحث في المحادثة" }));
    const box = screen.getByRole("textbox", { name: "البحث في المحادثة" });
    await user.type(box, "stream");

    await waitFor(() => expect(getCount()).toBe("1 من 3"));
    expect(
      screen.getByRole("button", { name: "النتيجة التالية" }),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "إغلاق البحث" })).toBeDefined();
  });

  it("closes an open tooltip on Escape without closing the find bar", async () => {
    const user = openChat();
    await openFind(user);

    await user.hover(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() => expect(screen.getByRole("tooltip")).toBeDefined());

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
    expect(queryBox()).not.toBeNull();

    await user.keyboard("{Escape}");
    expect(queryBox()).toBeNull();
  });

  it("names the bar's own buttons in tooltips instead of titles", async () => {
    const user = openChat();
    await find(user, "stream", "1 of 3");

    for (const name of ["Previous match", "Next match", "Close find"]) {
      const button = screen.getByRole("button", { name });
      expect(button.getAttribute("title")).toBeNull();

      await user.hover(button);

      await waitFor(() =>
        expect(screen.getByRole("tooltip").textContent).toBe(name),
      );
      await user.unhover(button);
      await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
    }
  });

  it("does not open a button's tooltip when closing find moves focus back to it", async () => {
    const user = openChat();
    const findButton = screen.getByRole("button", {
      name: "Find in conversation",
    });

    expect(findButton.getAttribute("title")).toBeNull();

    await openFind(user);
    await user.keyboard("{Escape}");

    expect(queryBox()).toBeNull();
    expect(document.activeElement).toBe(findButton);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});
