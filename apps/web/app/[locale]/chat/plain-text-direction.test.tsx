// @vitest-environment jsdom
/**
 * The person's plain text (the composer, a sent Message, a Queued message and
 * Reasoning) takes the direction most of each line's words have.
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

const ARABIC_LINE =
  "React هو مكتبة لبناء واجهات المستخدم التفاعلية وهي سهلة جدا في التعلم والاستخدام";
const ENGLISH_LINE =
  "This is a long enough English sentence to settle its own direction";
const TWO_LINES = `${ARABIC_LINE}\n${ENGLISH_LINE}`;

const openChat = async (locale = "en") => {
  const server = createChatTestServer();
  const fetch = vi.fn(server.fetch);
  vi.stubGlobal("fetch", fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, user: userEvent.setup() };
};

const getComposer = () => screen.getByRole("textbox", { name: "Message" });

const readDirs = (lines: Iterable<Element>) =>
  Array.from(lines, (line) => [
    line.getAttribute("dir"),
    line.getAttribute("lang"),
  ]);

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("a Message the person sent", () => {
  it("shows each line in the direction its own words have", async () => {
    const { user } = await openChat();

    await user.click(getComposer());
    await user.paste(TWO_LINES);
    await user.keyboard("{Enter}");
    const message = await screen.findByRole("article", { name: "You" });

    expect(readDirs(message.querySelectorAll("[data-line]"))).toEqual([
      ["rtl", "ar"],
      ["ltr", "en"],
    ]);
  });
});

describe("the composer's box", () => {
  it("is right to left once its first words are mostly Arabic, and changes at most once while typed", async () => {
    const { user } = await openChat();
    const box = getComposer();
    const seen = [box.getAttribute("dir")];
    const observer = new MutationObserver(() =>
      seen.push(box.getAttribute("dir")),
    );

    observer.observe(box, { attributes: true, attributeFilter: ["dir"] });
    await user.type(box, ARABIC_LINE);
    observer.disconnect();
    const changes = seen.filter((dir, at) => at > 0 && dir !== seen[at - 1]);

    expect(changes.length).toBeLessThanOrEqual(1);
    expect(box.getAttribute("dir")).toBe("rtl");
    expect(box.getAttribute("lang")).toBe("ar");
  });

  it("follows the UI locale's direction while empty", async () => {
    await openChat("ar");
    const box = screen.getByRole("textbox", { name: "الرسالة" });

    expect(box.getAttribute("dir")).toBe("rtl");
    expect(box.getAttribute("lang")).toBe("ar");
  });
});

describe("an address or a number inside a line", () => {
  // Its punctuation and signs would otherwise follow the line's direction.
  it("is isolated in a Queued message", async () => {
    const { server, user } = await openChat("ar");
    server.holdBefore((_, text) => text.length > 0);
    const composer = () => screen.getByRole("textbox", { name: "الرسالة" });
    await user.type(composer(), "Explain the quadratic formula{Enter}");
    await user.click(composer());
    await user.paste(
      "افتح https://react.dev/learn?a=1. ثم -5% و $1,200.50 و ١٢/٣٤ مع React19",
    );
    await user.keyboard("{Enter}");
    const queue = await screen.findByRole("list", {
      name: "رسائل في الانتظار",
    });

    expect(
      Array.from(queue.querySelectorAll("bdi"), (piece) => piece.textContent),
    ).toEqual(["https://react.dev/learn?a=1", "-5%", "$1,200.50", "١٢/٣٤"]);
    // Nothing of the line is lost around them.
    expect(queue.querySelector("[data-line]")?.textContent).toBe(
      "افتح https://react.dev/learn?a=1. ثم -5% و $1,200.50 و ١٢/٣٤ مع React19",
    );
  });
});

describe("a short line", () => {
  const LABELS = {
    en: { composer: "Message", user: "You" },
    ar: { composer: "الرسالة", user: "أنت" },
  };
  const readComposer = (box: Element) =>
    (box.querySelector("p") ?? box).getAttribute("dir");

  // The UI locale, what's typed, and the direction it's shown in.
  it.each([
    ["en", "مرحبا", "rtl"],
    ["en", "React هو مكتبة", "rtl"],
    ["ar", "React هو مكتبة", "rtl"],
    ["ar", "Hello", "rtl"],
    ["ar", "Hello to you", "ltr"],
    ["en", "`npm i` مرحبا", "rtl"],
    ["ar", "see https://react.dev/learn/start", "rtl"],
  ] as const)(
    "sent from the %s UI (%s) keeps the direction the composer showed",
    async (locale, text, dir) => {
      const { user } = await openChat(locale);
      const labels = LABELS[locale];
      const box = screen.getByRole("textbox", { name: labels.composer });

      await user.click(box);
      await user.paste(text);
      expect(
        readComposer(screen.getByRole("textbox", { name: labels.composer })),
      ).toBe(dir);
      await user.keyboard("{Enter}");
      const message = await screen.findByRole("article", { name: labels.user });
      const block = message.querySelector("[data-markdown-block]");

      expect(block?.getAttribute("dir")).toBe(dir);
      expect(block?.getAttribute("lang")).toBe(dir === "rtl" ? "ar" : "en");
    },
  );

  it("chains each paragraph from the line before it, as the composer did", async () => {
    const { user } = await openChat();

    await user.click(getComposer());
    // The last line of the first paragraph is Arabic, so "ok" follows it.
    await user.paste(`${ENGLISH_LINE}\nمرحبا\n\nok`);
    await user.keyboard("{Enter}");
    const message = await screen.findByRole("article", { name: "You" });

    expect(readDirs(message.querySelectorAll("[data-markdown-block]"))).toEqual(
      [
        ["ltr", "en"],
        ["rtl", "ar"],
      ],
    );
  });
});

describe("a Queued message", () => {
  it("shows each line in the direction it will have when sent", async () => {
    const { server, user } = await openChat();

    server.holdBefore((_, text) => text.includes("discriminant"));
    await user.type(getComposer(), "First quadratic question{Enter}");
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("article", { name: "Answer" })
          .at(-1)
          ?.textContent?.includes("discriminant"),
      ).toBe(true),
    );
    await user.click(getComposer());
    await user.paste(TWO_LINES);
    await user.keyboard("{Enter}");
    const queue = await screen.findByRole("list", { name: "Queued messages" });

    expect(readDirs(queue.querySelectorAll("[data-line]"))).toEqual([
      ["rtl", "ar"],
      ["ltr", "en"],
    ]);
  });
});
