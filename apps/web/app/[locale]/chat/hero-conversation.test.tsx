// @vitest-environment jsdom
/** Hero empty Conversation with the Mascot and Starter suggestions (#109). */
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Locale } from "@/config/locales.const";
import { ChatScreen } from "@/modules/chat";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import { saveDemoSettings } from "./saved-settings";

const COPY = {
  en: {
    greeting: "What would you like to explore today?",
    suggestions: "Starter suggestions",
    composer: "Message",
  },
  ar: {
    greeting: "ما الذي تودّ استكشافه اليوم؟",
    suggestions: "اقتراحات للبدء",
    composer: "الرسالة",
  },
} as const;

const renderHero = (locale: Locale, isMascotEnabled = true) => {
  saveDemoSettings();
  const server = createChatTestServer();
  server.holdBefore((next) => next.type === "start");
  vi.stubGlobal("fetch", server.fetch);
  render(<ChatScreen locale={locale} isMascotEnabled={isMascotEnabled} />);

  return { server, user: userEvent.setup() };
};

const originalRect = HTMLElement.prototype.getBoundingClientRect;

/** jsdom lays nothing out: a big box in the hero, a small one on the composer. */
const mockMascotRects = () => {
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    if (!this.matches("[data-mascot]")) {
      return originalRect.call(this);
    }

    return this.dataset["mascotPlacement"] === "hero"
      ? new DOMRect(300, 120, 112, 112)
      : new DOMRect(560, 520, 56, 56);
  };
};

afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = originalRect;
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

for (const locale of ["en", "ar"] as const) {
  const copy = COPY[locale];

  describe(`hero empty Conversation in /${locale}/chat`, () => {
    it("shows the Mascot in the hero above the greeting and staggered Starter suggestions", () => {
      renderHero(locale);

      const hero = document.querySelector("[data-empty-hero]");
      expect(hero).not.toBeNull();
      const mascot = hero?.querySelector("[data-mascot]");
      expect(mascot?.getAttribute("data-mascot-placement")).toBe("hero");
      expect(
        document.querySelector("[data-composer] [data-mascot]"),
      ).toBeNull();

      const heading = screen.getByRole("heading", { name: copy.greeting });
      expect(mascot?.compareDocumentPosition(heading)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );

      const items = within(
        screen.getByRole("region", { name: copy.suggestions }),
      ).getAllByRole("listitem");
      expect(items).toHaveLength(6);
      expect(
        items.map((item) =>
          (item as HTMLElement).style.getPropertyValue("--stagger-index"),
        ),
      ).toEqual(["0", "1", "2", "3", "4", "5"]);
    });

    it("moves the Mascot onto the composer and plays the send shot when picking a Starter suggestion", async () => {
      const { user } = renderHero(locale);
      const firstSuggestion = within(
        screen.getByRole("region", { name: copy.suggestions }),
      ).getAllByRole("button")[0]!;

      await user.click(firstSuggestion);

      expect(document.querySelector("[data-empty-hero]")).toBeNull();
      const perched = document.querySelector("[data-composer] [data-mascot]");
      expect(perched).not.toBeNull();
      expect(perched?.getAttribute("data-mascot-placement")).toBe("perched");
      expect(perched?.getAttribute("data-mascot-trigger")).toBe("send");

      const arrow = perched?.querySelector<HTMLElement>("[data-mascot-arrow]");
      await waitFor(() =>
        expect(arrow?.style.transform).toContain("translateY"),
      );
    });

    it("moves the Mascot onto the composer and plays the send shot when sending from the composer", async () => {
      const { user } = renderHero(locale);

      await user.type(
        screen.getByRole("textbox", { name: copy.composer }),
        "Hello{Enter}",
      );

      expect(document.querySelector("[data-empty-hero]")).toBeNull();
      const perched = document.querySelector("[data-composer] [data-mascot]");
      expect(perched).not.toBeNull();
      expect(perched?.getAttribute("data-mascot-placement")).toBe("perched");
      expect(perched?.getAttribute("data-mascot-trigger")).toBe("send");

      const arrow = perched?.querySelector<HTMLElement>("[data-mascot-arrow]");
      await waitFor(() =>
        expect(arrow?.style.transform).toContain("translateY"),
      );
    });

    it("lets the first Message sent from the hero enter as a new one", async () => {
      const { user } = renderHero(locale);

      await user.type(
        screen.getByRole("textbox", { name: copy.composer }),
        "Hello{Enter}",
      );

      expect(
        document.querySelector("[data-message-id] [data-message-enter]"),
      ).not.toBeNull();
    });

    // As `pnpm dev` runs it, with every new component's effects run twice.
    it("lands on the composer under StrictMode, not where the flight began", async () => {
      mockMascotRects();
      saveDemoSettings();
      const server = createChatTestServer();
      server.holdBefore((next) => next.type === "start");
      vi.stubGlobal("fetch", server.fetch);
      render(
        <StrictMode>
          <ChatScreen locale={locale} isMascotEnabled />
        </StrictMode>,
      );

      await userEvent
        .setup()
        .type(
          screen.getByRole("textbox", { name: copy.composer }),
          "Hello{Enter}",
        );

      const mascot = document.querySelector<HTMLElement>(
        "[data-composer] [data-mascot]",
      )!;
      await waitFor(() => expect(mascot.style.transform).toBe("none"), {
        timeout: 4000,
      });
    });

    it("draws one Mascot, and the same drawing before and after it perches", async () => {
      const { user } = renderHero(locale);
      const drawing = document.querySelector("[data-mascot-drawing]");

      await user.type(
        screen.getByRole("textbox", { name: copy.composer }),
        "Hello{Enter}",
      );

      expect(document.querySelector("[data-composer] [data-mascot]")).not.toBe(
        null,
      );
      expect(document.querySelectorAll("[data-mascot]")).toHaveLength(1);
      expect(document.querySelector("[data-mascot-drawing]")).toBe(drawing);
    });

    it("keeps the greeting and Starter suggestions working when the Mascot is off", async () => {
      const { user } = renderHero(locale, false);

      expect(document.querySelector("[data-empty-hero]")).not.toBeNull();
      expect(document.querySelector("[data-mascot]")).toBeNull();
      expect(
        screen.getByRole("heading", { name: copy.greeting }),
      ).toBeDefined();

      const firstSuggestion = within(
        screen.getByRole("region", { name: copy.suggestions }),
      ).getAllByRole("button")[0]!;
      await user.click(firstSuggestion);

      expect(document.querySelector("[data-empty-hero]")).toBeNull();
      expect(document.querySelector("[data-mascot]")).toBeNull();
    });
  });
}
