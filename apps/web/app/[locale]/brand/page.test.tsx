// @vitest-environment jsdom
/** The brand style guide page, tested at the page seam in English and Arabic. */
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import BrandPage from "./page";

const LOCALES = {
  en: {
    toolCallButton: /Searched 2 sources/,
    sourceLink: "Source 1: W3C Bidirectional Text Algorithm",
    wrapCode: "Wrap lines",
    copyCode: "Copy code",
    popoverTrigger: /Reasoning model/,
    popoverItem: "Standard model",
    dialogTrigger: "Open settings dialog",
    dialogTitle: "AI settings",
    dialogClose: "Close",
    composerBox: "Message",
    sendButton: "Send",
    queuedList: "Queued messages",
    scrollToBottom: "Scroll to bottom",
    newContent: "New content",
    findRegion: "Find in conversation",
    findPrevious: "Previous match",
    findNext: "Next match",
    findClose: "Close find",
    currentMatchLabel: "Current",
  },
  ar: {
    toolCallButton: /تم البحث في مصدرين/,
    sourceLink: "المصدر 1: خوارزمية النص ثنائي الاتجاه من W3C",
    wrapCode: "التفاف الأسطر",
    copyCode: "نسخ الشيفرة",
    popoverTrigger: /نموذج تحليلي/,
    popoverItem: "نموذج قياسي",
    dialogTrigger: "فتح نافذة الإعدادات",
    dialogTitle: "إعدادات الذكاء الاصطناعي",
    dialogClose: "إغلاق",
    composerBox: "الرسالة",
    sendButton: "إرسال",
    queuedList: "رسائل في الانتظار",
    scrollToBottom: "الانتقال إلى الأسفل",
    newContent: "محتوى جديد",
    findRegion: "البحث في المحادثة",
    findPrevious: "النتيجة السابقة",
    findNext: "النتيجة التالية",
    findClose: "إغلاق البحث",
    currentMatchLabel: "الحالي",
  },
} as const;

const renderBrand = async (locale: keyof typeof LOCALES) => {
  render(await BrandPage({ params: Promise.resolve({ locale }) }));
  return {
    user: userEvent.setup(),
    copy: LOCALES[locale],
  };
};

afterEach(() => {
  cleanup();
});

describe("BrandPage component showcase", () => {
  it.each(["en", "ar"] as const)(
    "renders the real interactive tool-call card, source chip, and code block in /%s/brand",
    async (locale) => {
      const { user, copy } = await renderBrand(locale);

      // Real ToolCallCard: expands to reveal its list of sources.
      const toolCallToggle = screen.getByRole("button", {
        name: copy.toolCallButton,
      });
      expect(toolCallToggle.getAttribute("aria-expanded")).toBe("false");
      await user.click(toolCallToggle);
      expect(toolCallToggle.getAttribute("aria-expanded")).toBe("true");
      const sourcesList = screen.getByRole("list", {
        name: copy.toolCallButton,
      });
      expect(
        within(sourcesList).getByRole("link", {
          name: /W3C Bidirectional Text Algorithm|خوارزمية النص ثنائي الاتجاه/,
        }),
      ).toBeTruthy();

      // Real SourceChip inside SourcesProvider: link with translated citation label.
      const citationLink = screen.getByRole("link", { name: copy.sourceLink });
      expect(citationLink.getAttribute("href")).toBe(
        "https://www.w3.org/International/articles/inline-bidi-markup/",
      );

      // Real CodeBlockView: wrap toggle and copy button in the active locale.
      const wrapButton = screen.getByRole("button", { name: copy.wrapCode });
      expect(wrapButton.getAttribute("aria-pressed")).toBe("false");
      await user.click(wrapButton);
      expect(wrapButton.getAttribute("aria-pressed")).toBe("true");
      expect(screen.getByRole("button", { name: copy.copyCode })).toBeTruthy();
    },
  );

  it.each(["en", "ar"] as const)(
    "renders interactive popover menu and settings dialog in /%s/brand",
    async (locale) => {
      const { user, copy } = await renderBrand(locale);

      // Real DropdownMenu for popover-menu.
      await user.click(
        screen.getByRole("button", { name: copy.popoverTrigger }),
      );
      const menu = screen.getByRole("menu");
      const option = within(menu).getByRole("menuitemradio", {
        name: copy.popoverItem,
      });
      await user.click(option);
      expect(
        screen.getByRole("button", { name: new RegExp(copy.popoverItem) }),
      ).toBeTruthy();

      // Real Dialog for sheet.
      await user.click(
        screen.getByRole("button", { name: copy.dialogTrigger }),
      );
      const dialog = screen.getByRole("dialog", { name: copy.dialogTitle });
      expect(dialog).toBeTruthy();
      await user.click(
        within(dialog).getByRole("button", { name: copy.dialogClose }),
      );
      expect(screen.queryByRole("dialog")).toBeNull();
    },
  );

  it.each(["en", "ar"] as const)(
    "renders real composer, queued message, scroll-to-bottom, find bar, and find matches in /%s/brand",
    async (locale) => {
      const { copy } = await renderBrand(locale);

      // Composer
      expect(
        screen.getByRole("textbox", { name: copy.composerBox }),
      ).toBeTruthy();
      expect(
        screen.getByRole("button", { name: copy.sendButton }),
      ).toBeTruthy();

      // Queued message as a real list
      const queuedList = screen.getByRole("list", { name: copy.queuedList });
      expect(
        within(queuedList).getAllByRole("listitem").length,
      ).toBeGreaterThan(0);

      // Scroll-to-bottom (icon-only and widened "New content")
      expect(
        screen.getByRole("button", { name: copy.scrollToBottom }),
      ).toBeTruthy();
      expect(
        screen.getByRole("button", { name: copy.newContent }),
      ).toBeTruthy();

      // Find bar
      const findRegion = screen.getByRole("search", { name: copy.findRegion });
      expect(
        within(findRegion).getByRole("textbox", { name: copy.findRegion }),
      ).toBeTruthy();
      expect(
        within(findRegion).getByRole("button", { name: copy.findPrevious }),
      ).toBeTruthy();
      expect(
        within(findRegion).getByRole("button", { name: copy.findNext }),
      ).toBeTruthy();
      expect(
        within(findRegion).getByRole("button", { name: copy.findClose }),
      ).toBeTruthy();

      // Find match current state label is localized (never raw English "current" in Arabic)
      expect(screen.getByText(copy.currentMatchLabel)).toBeTruthy();
    },
  );
});

describe("BrandPage motion tokens", () => {
  it.each([
    ["en", "Motion", "Play"],
    ["ar", "الحركة", "تشغيل"],
  ] as const)(
    "lists every Motion token with its value in /%s/brand",
    async (locale, heading, play) => {
      await renderBrand(locale);

      const section = screen.getByRole("region", { name: heading });
      for (const text of [
        "micro",
        "150ms",
        "stagger",
        "60ms",
        "loop",
        "1600ms",
        "cubic-bezier(0.22, 1, 0.36, 1)",
        "flight",
        "stiffness 90 · damping 16 · mass 1",
      ]) {
        expect(within(section).getAllByText(text).length).toBeGreaterThan(0);
      }
      expect(within(section).getByRole("button", { name: play })).toBeTruthy();
    },
  );
});
