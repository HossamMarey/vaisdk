// @vitest-environment jsdom
/** Reading back through a long Conversation, only part of which is drawn. */
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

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
