// @vitest-environment jsdom
/**
 * The Mascot's art isn't ready (#112), so the screen as people get it has
 * nothing Mascot-shaped: not in the hero, on the composer or in the settings.
 */
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

const COPY = {
  en: {
    suggestions: "Starter suggestions",
    composer: "Message",
    settings: "AI settings",
    mascot: "Mascot",
  },
  ar: {
    suggestions: "اقتراحات للبدء",
    composer: "الرسالة",
    settings: "إعدادات الذكاء الاصطناعي",
    mascot: "الهدهد",
  },
} as const;

const STORAGE_KEY = "sahm.ai-settings.v1";

/** Every mark the Mascot leaves on the page. */
const MASCOT_SELECTOR =
  "[data-mascot], [data-mascot-drawing], [data-hero-mascot-slot]";

const getPage = (locale: string) =>
  ChatPage({ params: Promise.resolve({ locale }) });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

for (const locale of ["en", "ar"] as const) {
  const copy = COPY[locale];

  describe(`the Mascot with no art, in /${locale}/chat`, () => {
    it("is nowhere in the server's HTML", async () => {
      expect(renderToString(await getPage(locale))).not.toMatch(
        /data-mascot=|data-hero-mascot-slot/,
      );
    });

    it("is in neither the hero nor the composer", async () => {
      saveDemoSettings();
      const server = createChatTestServer();
      server.holdBefore((next) => next.type === "start");
      vi.stubGlobal("fetch", server.fetch);
      render(await getPage(locale));
      const user = userEvent.setup();

      expect(
        within(
          screen.getByRole("region", { name: copy.suggestions }),
        ).getAllByRole("listitem"),
      ).toHaveLength(6);
      expect(document.querySelector(MASCOT_SELECTOR)).toBeNull();

      await user.type(
        screen.getByRole("textbox", { name: copy.composer }),
        "Hello{Enter}",
      );

      expect(document.querySelector("[data-composer]")).not.toBeNull();
      expect(document.querySelector(MASCOT_SELECTOR)).toBeNull();
    });

    it("has no switch in the AI settings, and leaves the saved choice alone", async () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          state: { settings: { mode: "demo" }, mascotEnabled: false },
          version: 0,
        }),
      );
      render(await getPage(locale));

      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: copy.settings }));

      expect(screen.getByRole("dialog")).toBeDefined();
      expect(screen.queryByRole("switch", { name: copy.mascot })).toBeNull();
      expect(window.localStorage.getItem(STORAGE_KEY)).toContain(
        '"mascotEnabled":false',
      );
    });
  });
}
