// @vitest-environment jsdom
/** Switching the UI locale from the chat header, with the real routes behind the chat. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings, saveLiveSettings } from "./saved-settings";

/** Words from the last sentence of the quadratic formula Scripted answer. */
const ANSWER_END = "So the solutions are";

const openChat = async (locale: "en" | "ar" = "en") => {
  window.history.replaceState(null, "", `/${locale}/chat`);
  const server = createChatTestServer();
  vi.stubGlobal("fetch", vi.fn(server.fetch));
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, user: userEvent.setup() };
};

const getSwitcher = (name: string | RegExp) =>
  screen.getByRole("button", { name });
const getComposer = (name: string) =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name });
const getAnswers = (name: string) => screen.queryAllByRole("article", { name });

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  document.documentElement.removeAttribute("lang");
  document.documentElement.removeAttribute("dir");
});

describe("the language switcher in the chat header", () => {
  it("is named after the other language, in that language, and carries its lang", async () => {
    await openChat("en");
    const toArabic = getSwitcher(/العربية/);

    expect(toArabic.textContent).toContain("العربية");
    expect(toArabic.querySelector("[lang=ar]")?.textContent).toBe("العربية");
    expect(toArabic.getAttribute("aria-label")).toBe(
      "Switch language to العربية",
    );

    cleanup();
    await openChat("ar");
    const toEnglish = getSwitcher(/English/);

    expect(toEnglish.querySelector("[lang=en]")?.textContent).toBe("English");
    expect(toEnglish.getAttribute("aria-label")).toBe(
      "تبديل اللغة إلى English",
    );
  });

  it("opens /ar/chat in Arabic and right to left", async () => {
    await openChat("ar");

    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    expect(getComposer("الرسالة")).toBeDefined();
  });

  it("flips <html>, every label and the address, without a new history entry", async () => {
    const { user } = await openChat("en");
    const entries = window.history.length;
    await user.click(getSwitcher(/العربية/));

    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    expect(getComposer("الرسالة")).toBeDefined();
    expect(window.location.pathname).toBe("/ar/chat");
    expect(window.history.length).toBe(entries);

    await user.click(getSwitcher(/English/));

    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(getComposer("Message")).toBeDefined();
    expect(window.location.pathname).toBe("/en/chat");
    expect(window.history.length).toBe(entries);
  });

  it("keeps the address's search and hash", async () => {
    const { user } = await openChat("en");
    window.history.replaceState(null, "", "/en/chat?q=1#top");
    await user.click(getSwitcher(/العربية/));

    expect(window.location.pathname + window.location.search).toBe(
      "/ar/chat?q=1",
    );
    expect(window.location.hash).toBe("#top");
  });

  it("keeps a streaming Answer streaming, and the draft, the queue and the focus", async () => {
    const { server, user } = await openChat("en");
    server.holdBefore((_, sentText) => sentText.includes("discriminant"));
    await user.type(getComposer("Message"), "First quadratic question{Enter}");
    await waitFor(() =>
      expect(getAnswers("Answer").at(-1)?.textContent).toContain(
        "discriminant",
      ),
    );
    await user.type(getComposer("Message"), "Queued question{Enter}");
    await user.type(getComposer("Message"), "an unsent draft");
    const answer = getAnswers("Answer").at(-1);

    await user.click(getSwitcher(/العربية/));

    // The same element, so nothing remounted.
    expect(getAnswers("الإجابة").at(-1)).toBe(answer);
    expect(getComposer("الرسالة").value).toBe("an unsent draft");
    const queue = screen.getByRole("list", { name: "رسائل في الانتظار" });
    expect(queue.textContent).toContain("Queued question");
    expect(document.activeElement).toBe(getSwitcher(/English/));

    server.release();

    await waitFor(() =>
      expect(getAnswers("الإجابة").at(0)?.textContent).toContain(ANSWER_END),
    );
    expect(getAnswers("الإجابة").at(0)?.textContent).toContain("discriminant");
    expect(getComposer("الرسالة").value).toBe("an unsent draft");
  });

  it("opens menus in the new direction after a switch", async () => {
    saveLiveSettings();
    const { user } = await openChat("en");
    await user.click(getSwitcher(/العربية/));
    await user.click(screen.getByRole("button", { name: /^الجهد/ }));

    expect(screen.getByRole("menu").getAttribute("dir")).toBe("rtl");
    await user.keyboard("{Escape}");

    await user.click(getSwitcher(/English/));
    await user.click(screen.getByRole("button", { name: /^Effort/ }));

    expect(screen.getByRole("menu").getAttribute("dir")).toBe("ltr");
  });
});
