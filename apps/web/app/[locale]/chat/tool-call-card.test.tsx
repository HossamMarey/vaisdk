// @vitest-environment jsdom
/** Tool call card on the chat screen, with the real chat route behind it. */
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ScriptedAnswer } from "@sahm/shared/demo";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

const openChat = async (
  locale = "en",
  options?: Parameters<typeof createChatTestServer>[0],
) => {
  saveDemoSettings();
  const server = createChatTestServer(options);
  const fetch = vi.fn(server.fetch);
  vi.stubGlobal("fetch", fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, fetch, user: userEvent.setup() };
};

const ask = (
  user: ReturnType<typeof userEvent.setup>,
  locale: "en" | "ar",
  text: string,
) =>
  user.type(
    screen.getByRole("textbox", {
      name: locale === "ar" ? "الرسالة" : "Message",
    }),
    `${text}{Enter}`,
  );

const makeSearchAnswer = (
  query: string,
  sources: Array<{ title: string; url: string; snippet: string }>,
): ScriptedAnswer => ({
  id: "tool-call-test",
  language: "en",
  prompt: "Search test",
  keywords: ["search"],
  steps: [
    {
      type: "tool-call",
      toolName: "webSearch",
      input: { query },
      result: { sources },
    },
    { type: "text", text: "Done." },
  ],
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, "hidden");
  window.localStorage.clear();
});

const setTabHidden = (isHidden: boolean) =>
  act(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: isHidden,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });

describe("Tool call card", () => {
  it("stops the shimmer while the tab is hidden, and starts it again after", async () => {
    const answer = makeSearchAnswer("hidden tab query", []);
    const { server, user } = await openChat("en", {
      chooseAnswer: () => ({ answer, isExactMatch: true }),
    });
    server.holdBefore((next) => next.type === "tool-output-available");
    const getShimmer = () =>
      document.querySelector("[aria-busy='true'] [data-tool-call-shimmer]");

    await ask(user, "en", "Search test");
    await waitFor(() => expect(getShimmer()).not.toBeNull());

    setTabHidden(true);
    expect(getShimmer()).toBeNull();

    setTabHidden(false);
    expect(getShimmer()).not.toBeNull();
    server.release();
  });

  it.each([
    ["en" as const, "React 19 features", "Searching for React 19 features…"],
    ["ar" as const, "React 19 features", "جارٍ البحث عن React 19 features…"],
  ])(
    "shows what it is searching for with a shimmer while pending in %s",
    async (locale, query, expectedLabel) => {
      const answer = makeSearchAnswer(query, [
        {
          title: "React 19",
          url: "https://react.dev/blog/2024/12/05/react-19",
          snippet: "Release notes.",
        },
      ]);
      const { server, user } = await openChat(locale, {
        chooseAnswer: () => ({ answer, isExactMatch: true }),
      });
      server.holdBefore((next) => next.type === "tool-output-available");

      await ask(user, locale, "Search test");

      await waitFor(() => {
        expect(document.querySelector("[aria-busy='true']")?.textContent).toBe(
          expectedLabel,
        );
      });
      expect(
        document.querySelector("[aria-busy='true'] [data-tool-call-shimmer]"),
      ).not.toBeNull();

      server.release();
      await waitFor(() =>
        expect(document.querySelector("[aria-busy='true']")).toBeNull(),
      );
    },
  );

  it("shows a closed one-line summary when done, and opens to that Tool call's own Sources without numbers", async () => {
    const firstSources = Array.from({ length: 5 }, (_, index) => ({
      title: `First source ${index + 1}`,
      url: `https://first.example.com/${index + 1}`,
      snippet: `Snippet ${index + 1}`,
    }));
    const secondSources = [
      {
        title: "Second tool source",
        url: "https://second.example.com/1",
        snippet: "Other snippet",
      },
    ];
    const multiToolAnswer: ScriptedAnswer = {
      id: "two-searches",
      language: "en",
      prompt: "Compare two topics",
      keywords: ["compare"],
      steps: [
        {
          type: "tool-call",
          toolName: "webSearch",
          input: { query: "first topic" },
          result: { sources: firstSources },
        },
        {
          type: "tool-call",
          toolName: "webSearch",
          input: { query: "second topic" },
          result: { sources: secondSources },
        },
        { type: "text", text: "Combined answer [1][6]." },
      ],
    };

    const { user } = await openChat("en", {
      chooseAnswer: () => ({ answer: multiToolAnswer, isExactMatch: true }),
    });

    await ask(user, "en", "Compare two topics");

    const firstButton = await screen.findByRole("button", {
      name: "Searched 5 sources",
    });
    const secondButton = screen.getByRole("button", {
      name: "Searched 1 source",
    });

    expect(firstButton.getAttribute("aria-expanded")).toBe("false");
    expect(secondButton.getAttribute("aria-expanded")).toBe("false");
    expect(
      screen.queryByRole("list", { name: "Searched 5 sources" }),
    ).toBeNull();

    await user.click(firstButton);

    expect(firstButton.getAttribute("aria-expanded")).toBe("true");
    const cardList = screen.getByRole("list", { name: "Searched 5 sources" });
    expect(cardList.tagName).toBe("UL");
    const links = Array.from(cardList.querySelectorAll("a"));
    expect(links).toHaveLength(5);
    expect(links[0]?.textContent).toContain("First source 1");
    expect(links[0]?.textContent).toContain("first.example.com");
    expect(links[0]?.textContent).not.toMatch(/^1\b/);
    expect(links[0]?.getAttribute("href")).toBe("https://first.example.com/1");
    expect(links[0]?.getAttribute("target")).toBe("_blank");
    expect(links[0]?.getAttribute("rel")).toContain("noopener");
    expect(links[0]?.getAttribute("rel")).toContain("noreferrer");
    expect(cardList.textContent).not.toContain("Second tool source");

    await user.click(firstButton);

    await waitFor(() =>
      expect(
        screen.queryByRole("list", { name: "Searched 5 sources" }),
      ).toBeNull(),
    );
    expect(firstButton.getAttribute("aria-expanded")).toBe("false");
  });

  it.each([
    [0, "Searched the web"],
    [1, "Searched 1 source"],
    [2, "Searched 2 sources"],
    [3, "Searched 3 sources"],
    [11, "Searched 11 sources"],
    [100, "Searched 100 sources"],
  ])("reads right for %d sources in English", async (count, expectedLabel) => {
    const sources = Array.from({ length: count }, (_, index) => ({
      title: `Source ${index + 1}`,
      url: `https://example.com/${index + 1}`,
      snippet: "Snippet.",
    }));
    const answer = makeSearchAnswer("test", sources);
    const { user } = await openChat("en", {
      chooseAnswer: () => ({ answer, isExactMatch: true }),
    });

    await ask(user, "en", "Search test");

    expect(await screen.findByText(expectedLabel)).toBeTruthy();
  });

  it.each([
    [1, "تم البحث في مصدر واحد"],
    [2, "تم البحث في مصدرين"],
    [3, "تم البحث في 3 مصادر"],
    [5, "تم البحث في 5 مصادر"],
    [11, "تم البحث في 11 مصدراً"],
    [100, "تم البحث في 100 مصدر"],
  ])(
    "uses the right Arabic plural for %d sources",
    async (count, expectedLabel) => {
      const sources = Array.from({ length: count }, (_, index) => ({
        title: `Source ${index + 1}`,
        url: `https://example.com/${index + 1}`,
        snippet: "Snippet.",
      }));
      const answer = makeSearchAnswer("اختبار", sources);
      const { user } = await openChat("ar", {
        chooseAnswer: () => ({ answer, isExactMatch: true }),
      });

      await ask(user, "ar", "Search test");

      const button = await screen.findByRole("button", { name: expectedLabel });
      expect(button.getAttribute("aria-expanded")).toBe("false");
    },
  );

  it.each([
    ["en" as const, "Searched the web"],
    ["ar" as const, "تم البحث في الويب"],
  ])(
    "says %s and does not open when done with no Sources",
    async (locale, expectedLabel) => {
      const answer = makeSearchAnswer("empty query", []);
      const { user } = await openChat(locale, {
        chooseAnswer: () => ({ answer, isExactMatch: true }),
      });

      await ask(user, locale, "Search test");

      const label = await screen.findByText(expectedLabel);
      expect(label.closest("button")).toBeNull();
      expect(screen.queryByRole("button", { name: expectedLabel })).toBeNull();
      // The Answer, which holds the card, lists nothing.
      expect(within(label.closest("article")!).queryByRole("list")).toBeNull();
    },
  );

  it("opens and closes by keyboard with a visible focus ring", async () => {
    const answer = makeSearchAnswer("keyboard test", [
      {
        title: "Keyboard Docs",
        url: "https://example.com/keyboard",
        snippet: "Keyboard navigation.",
      },
    ]);
    const { user } = await openChat("en", {
      chooseAnswer: () => ({ answer, isExactMatch: true }),
    });

    await ask(user, "en", "Search test");

    const button = await screen.findByRole("button", {
      name: "Searched 1 source",
    });
    expect(button.className).toContain("focus-visible:ring-2");
    expect(button.getAttribute("aria-expanded")).toBe("false");

    button.focus();
    await user.keyboard("{Enter}");

    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(
      screen.getByRole("list", { name: "Searched 1 source" }),
    ).toBeDefined();

    await user.keyboard(" ");

    await waitFor(() =>
      expect(
        screen.queryByRole("list", { name: "Searched 1 source" }),
      ).toBeNull(),
    );
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("stops the shimmer under prefers-reduced-motion", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    const answer = makeSearchAnswer("reduced motion query", [
      {
        title: "Reduced Motion",
        url: "https://example.com/motion",
        snippet: "Accessibility.",
      },
    ]);
    const { server, user } = await openChat("en", {
      chooseAnswer: () => ({ answer, isExactMatch: true }),
    });
    server.holdBefore((next) => next.type === "tool-output-available");

    await ask(user, "en", "Search test");

    await waitFor(() => {
      expect(document.querySelector("[aria-busy='true']")?.textContent).toBe(
        "Searching for reduced motion query…",
      );
    });
    expect(
      document.querySelector("[aria-busy='true'] [data-tool-call-shimmer]"),
    ).toBeNull();

    server.release();
    const button = await screen.findByRole("button", {
      name: "Searched 1 source",
    });
    await user.click(button);
    expect(
      screen.getByRole("list", { name: "Searched 1 source" }),
    ).toBeDefined();
  });

  it("keeps error and stopped cards non-expandable as before", async () => {
    const failedAnswer: ScriptedAnswer = {
      id: "failed-search-card",
      language: "en",
      prompt: "Fail test",
      keywords: ["fail"],
      steps: [
        {
          type: "tool-call",
          toolName: "webSearch",
          input: { query: "broken query" },
          error: "ECONNRESET",
        },
      ],
    };
    const { user } = await openChat("en", {
      chooseAnswer: () => ({ answer: failedAnswer, isExactMatch: true }),
    });

    await ask(user, "en", "Fail test");

    const errorLabel = await screen.findByText("Search failed");
    expect(errorLabel.closest("button")).toBeNull();
    expect(
      screen.getByText("Couldn't get results from the web."),
    ).toBeDefined();
    expect(document.body.textContent).not.toContain("ECONNRESET");
  });

  it("renders Sources as real list items and leaves unsafe addresses non-clickable", async () => {
    const answer = makeSearchAnswer("safety check", [
      {
        title: "Safe Docs",
        url: "https://safe.example.com/docs",
        snippet: "Safe snippet.",
      },
      {
        title: "Unsafe Script",
        url: "javascript:alert(1)",
        snippet: "Unsafe snippet.",
      },
    ]);
    const { user } = await openChat("en", {
      chooseAnswer: () => ({ answer, isExactMatch: true }),
    });

    await ask(user, "en", "Search test");

    const button = await screen.findByRole("button", {
      name: "Searched 2 sources",
    });
    await user.click(button);

    const cardList = screen.getByRole("list", { name: "Searched 2 sources" });
    const answerSources = screen.getByRole("list", { name: "Sources" });

    for (const list of [cardList, answerSources]) {
      const items = within(list).getAllByRole("listitem");
      expect(items).toHaveLength(2);
      for (const item of items) {
        expect(item.tagName).toBe("LI");
      }
      expect(
        within(list).getByRole("link", { name: /Safe Docs/ }),
      ).toBeDefined();
      expect(within(list).getByText("Unsafe Script")).toBeDefined();
      expect(
        within(list).queryByRole("link", { name: /Unsafe Script/ }),
      ).toBeNull();
    }
  });
});
