// @vitest-environment jsdom
/** Reading back through a long Conversation, only part of which is drawn. */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { ChatMessage } from "@sahm/shared";

import { ChatScreen } from "@/modules/chat";

import { saveDemoSettings } from "../chat/saved-settings";
import LongConversationPage from "./page";

// jsdom can't draw diagrams.
vi.mock("mermaid", () => ({
  default: { initialize: vi.fn(), render: async () => ({ svg: "<svg />" }) },
}));

const openLongConversation = async () =>
  render(
    await LongConversationPage({ params: Promise.resolve({ locale: "en" }) }),
  );

/** The Messages that are drawn, each as the list item that holds it. */
const getDrawnItems = () =>
  screen
    .getAllByRole("article", { name: /^(You|Answer)$/ })
    .map((article) => article.closest<HTMLElement>("[role=listitem]")!);

const getPositions = () =>
  getDrawnItems().map((item) => Number(item.getAttribute("aria-posinset")));

/** Scrolls the Conversation, as far as jsdom can: it has no layout. */
const scrollConversationTo = (top: number) => {
  const area = document.querySelector("[data-scroll-area]")!;

  area.scrollTop = top;
  fireEvent.scroll(area);
};
const scrollToStart = () => scrollConversationTo(0);
const scrollToEnd = () => scrollConversationTo(100_000);

const say = (id: string, role: "user" | "assistant", text: string) =>
  ({ id, role, parts: [{ type: "text", text }] }) satisfies ChatMessage;

/** An Answer with Reasoning and a search, then far too much to draw at once. */
const CONVERSATION: ChatMessage[] = [
  say("first-question", "user", "The first question"),
  {
    id: "first-answer",
    role: "assistant",
    parts: [
      { type: "reasoning", text: "A passing thought.", state: "done" },
      {
        type: "tool-webSearch",
        toolCallId: "search",
        state: "output-available",
        input: { query: "streaming" },
        output: {
          sources: [
            {
              title: "A page about streaming",
              url: "https://example.com/streaming",
              snippet: "How it works.",
            },
          ],
        },
      },
      { type: "text", text: "The first Answer." },
    ],
  },
  ...Array.from({ length: 30 }, (_, index) => [
    say(`question-${index}`, "user", `Question ${index}`),
    say(`answer-${index}`, "assistant", `Answer ${index}`),
  ]).flat(),
];

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

it("draws only the Messages near the view, opened at the end", async () => {
  await openLongConversation();

  const positions = getPositions();

  expect(positions.length).toBeLessThan(30);
  expect(positions.at(-1)).toBe(200);
  expect(Math.min(...positions)).toBeGreaterThan(170);
});

it("tells screen readers where each Message is, and how many there are", async () => {
  await openLongConversation();

  for (const item of getDrawnItems()) {
    expect(item.getAttribute("aria-setsize")).toBe("200");
  }
  const last = getDrawnItems().at(-1)!;

  expect(last.getAttribute("aria-posinset")).toBe("200");
  expect(within(last).getByRole("article", { name: "Answer" })).toBeDefined();
});

it("keeps open what the person opened, after they scroll away and back", async () => {
  render(<ChatScreen locale="en" initialMessages={CONVERSATION} />);
  const user = userEvent.setup();
  const getReasoning = () => screen.getByRole("button", { name: "Thinking…" });
  const getToolCall = () =>
    screen.getByRole("button", { name: "Searched 1 source" });

  scrollToStart();
  await user.click(getReasoning());
  await user.click(getToolCall());
  // Focus would keep the Message on the page.
  (document.activeElement as HTMLElement).blur();
  scrollToEnd();

  expect(screen.queryByText("The first Answer.")).toBeNull();

  scrollToStart();

  expect(getReasoning().getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByText("A passing thought.")).toBeDefined();
  expect(getToolCall().getAttribute("aria-expanded")).toBe("true");
  expect(
    screen.getByRole("link", { name: /A page about streaming/ }),
  ).toBeDefined();
});

it("keeps the Message that has keyboard focus, however far the person scrolls", () => {
  render(<ChatScreen locale="en" initialMessages={CONVERSATION} />);
  scrollToStart();
  const edit = within(getDrawnItems()[0]!.closest("[role=list]")!)
    .getAllByRole("button", { name: "Edit" })
    .at(0)!;

  edit.focus();
  scrollToEnd();

  expect(document.activeElement).toBe(edit);
  expect(screen.getByText("The first question")).toBeDefined();
  // Its neighbour too, so Tab goes on from here, but not the ones after.
  expect(screen.getByText("The first Answer.")).toBeDefined();
  expect(screen.queryByText("Question 3")).toBeNull();
});
