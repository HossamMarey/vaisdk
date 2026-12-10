// @vitest-environment jsdom
/** Half-written Markdown on the chat screen, held there mid-block. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

/**
 * Opens the chat and asks for an Answer that is `arrived` followed by `rest`,
 * held between the two. `rest` starts with a space, where a token ends.
 */
const holdAnswer = async (arrived: string, rest: string) => {
  const server = createChatTestServer({
    chooseAnswer: () => ({
      answer: {
        id: "test-answer",
        language: "en",
        prompt: "Go",
        keywords: ["go"],
        steps: [{ type: "text", text: arrived + rest }],
      },
      isExactMatch: true,
    }),
  });
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale: "en" }) }));
  const user = userEvent.setup();
  server.holdBefore((_, sentText) => sentText === arrived);
  await user.type(
    screen.getByRole("textbox", { name: "Message" }),
    "Go{Enter}",
  );

  return { server, user };
};

const getAnswer = () => screen.getByRole("article", { name: "Answer" });

/** The words on screen in the Live block, without a code block's header. */
const getLiveText = () => {
  const live = document.querySelector("[data-live]");

  return (live?.querySelector("pre") ?? live)?.textContent;
};

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("an Answer held mid-block", () => {
  it.each([
    ["bold", "Some **bold wor", " ds** here.", "Some bold wor", "strong"],
    ["italic", "Some *slanted wor", " ds* here.", "Some slanted wor", "em"],
    ["strikethrough", "Some ~~old wor", " ds~~ here.", "Some old wor", "del"],
    ["inline code", "Call `reverse(a", " , b)` now.", "Call reverse(a", "code"],
    [
      "a link",
      'See [the docs](https://a.test "All',
      ' of it")',
      "See the docs",
      "p",
    ],
    ["a marker", "Some words **", " bold**", "Some words", "p"],
    ["a Citation", "A claim [1", " ] here.", "A claim", "p"],
    ["math", "$$\nx = \\frac{1}", " {2}\n$$", "$$\nx = \\frac{1}", "p"],
    [
      "a code fence",
      "```ts\nconst answer =",
      " 42;\n```",
      "const answer =",
      "pre",
    ],
  ])("shows %s with no stray markers", async (_, arrived, rest, shown, tag) => {
    const { server } = await holdAnswer(arrived, rest);

    await waitFor(() => expect(getLiveText()).toBe(shown));
    expect(getAnswer().querySelector(`[data-live] ${tag}`)).not.toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();

    server.release();
    await screen.findByRole("button", { name: "Copy" });
  });

  it("hides a table row until it's complete", async () => {
    const { server } = await holdAnswer(
      "| Drink | Price |\n| --- | --- |\n| Tea | 5 |\n| Coff",
      " ee | 7 |",
    );
    const cells = () =>
      Array.from(
        getAnswer().querySelectorAll("th, td"),
        (cell) => cell.textContent,
      );

    await waitFor(() =>
      expect(cells()).toEqual(["Drink", "Price", "Tea", "5"]),
    );
    expect(getLiveText()).not.toContain("|");

    server.release();
    await screen.findByRole("button", { name: "Copy" });

    expect(cells()).toEqual(["Drink", "Price", "Tea", "5", "Coff ee", "7"]);
  });
});

describe("Stop mid-block", () => {
  it("shows what arrived as written, and copies it as written", async () => {
    const arrived = "First **done**.\n\nThen [the docs](https://a.test/pa";
    const { user } = await holdAnswer(arrived, " ge)");
    await waitFor(() =>
      expect(getAnswer().textContent).toContain("Then the docs"),
    );

    await user.click(screen.getByRole("button", { name: "Stop" }));
    await user.click(await screen.findByRole("button", { name: "Copy" }));

    expect(getAnswer().querySelector("strong")?.textContent).toBe("done");
    expect(getAnswer().textContent).toContain("Then [the docs](");
    expect(await navigator.clipboard.readText()).toBe(arrived);
  });
});
