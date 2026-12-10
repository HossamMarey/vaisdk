// @vitest-environment jsdom
/** The Demo mode note on the chat screen, answered by the real chat route. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";

const LOCALES = {
  en: {
    composer: "Message",
    send: "Send",
    answer: "Answer",
    note: "Demo mode: showing a sample answer. Connect a real AI to ask anything.",
  },
  ar: {
    composer: "الرسالة",
    send: "إرسال",
    answer: "الإجابة",
    note: "الوضع التجريبي: هذه إجابة مُعدّة مسبقًا كمثال. اربط ذكاءً اصطناعيًا حقيقيًا لتسأل عن أي شيء.",
  },
};

const STORAGE_KEY = "sahm.ai-settings.v1";
const DEMO_SETTINGS = JSON.stringify({
  state: { settings: { mode: "demo" } },
  version: 0,
});

const renderChat = async (locale: keyof typeof LOCALES) => {
  window.localStorage.setItem(STORAGE_KEY, DEMO_SETTINGS);
  const server = createChatTestServer();
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));
  const user = userEvent.setup();
  const copy = LOCALES[locale];

  return {
    server,
    send: async (text: string) => {
      await user.type(
        screen.getByRole("textbox", { name: copy.composer }),
        text,
      );
      await user.click(screen.getByRole("button", { name: copy.send }));
    },
    getAnswers: () => screen.queryAllByRole("article", { name: copy.answer }),
    getNotes: () =>
      screen.queryAllByRole("note").map((note) => note.textContent),
  };
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("the Demo mode note", () => {
  it("is on the Answer to a question of the person's own", async () => {
    const { send, getAnswers, getNotes } = await renderChat("en");

    await send("How do I solve a quadratic equation?");

    await waitFor(() =>
      expect(getAnswers()[0]?.textContent).toContain("So the solutions are"),
    );
    expect(getNotes()).toEqual([`${LOCALES.en.note}Connect a real AI`]);
    expect(getAnswers()[0]?.contains(screen.getByRole("note"))).toBe(true);
  });

  it("shows while the Answer is still arriving", async () => {
    const { server, send, getNotes } = await renderChat("en");
    server.holdBefore((_, sentText) => sentText.length > 0);

    await send("How do I solve a quadratic equation?");

    await waitFor(() =>
      expect(getNotes()).toEqual([`${LOCALES.en.note}Connect a real AI`]),
    );
    server.release();
  });

  it("is not on the Answer to a Starter suggestion's exact prompt", async () => {
    const { send, getAnswers, getNotes } = await renderChat("en");

    await send(
      "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step",
    );

    await waitFor(() =>
      expect(getAnswers()[0]?.textContent).toContain("So the solutions are"),
    );
    expect(getNotes()).toEqual([]);
  });

  it("is in the UI locale, whatever language the Answer is in", async () => {
    const { send, getAnswers, getNotes } = await renderChat("ar");

    await send("How do I solve a quadratic equation?");

    await waitFor(() =>
      expect(getAnswers()[0]?.textContent).toContain("So the solutions are"),
    );
    expect(getNotes()).toEqual([`${LOCALES.ar.note}اربط ذكاءً اصطناعيًا حقيقيًا`]);
    const note = screen.getByRole("note");
    expect(note.getAttribute("lang")).toBe("ar");
    expect(note.getAttribute("dir")).toBe("rtl");
  });
});
