/** Folding of long user Messages in the built app, in both UI locales. */
import { expect, test } from "@playwright/test";

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    composer: "Message",
    user: "You",
    answer: "Answer",
    showFull: "Show full message",
    showLess: "Show less",
    longMessageStart: "I'm rewriting our team's chat screen",
    slightlyLongLines: Array.from(
      { length: 9 },
      (_, index) => `Line ${index + 1} of a slightly long question.`,
    ).join("\n"),
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    composer: "الرسالة",
    user: "أنت",
    answer: "الإجابة",
    showFull: "عرض الرسالة كاملة",
    showLess: "عرض أقل",
    longMessageStart: "أعيد حالياً كتابة شاشة المحادثة",
    slightlyLongLines: Array.from(
      { length: 8 },
      (_, index) => `السطر ${index + 1} من سؤال متوسط الطول.`,
    ).join("\n"),
  },
} as const;

for (const [locale, copy] of Object.entries(LOCALES)) {
  test(`folds long user Messages, leaves short ones and Answers unfolded in /${locale}/long-conversation`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/long-conversation`);
    await page.getByRole("button", { name: copy.tryDemo }).click();

    const longMessage = page
      .getByRole("article", { name: copy.user })
      .filter({ hasText: copy.longMessageStart })
      .first();
    const showFullButton = longMessage.getByRole("button", {
      name: copy.showFull,
    });

    await expect(showFullButton).toBeVisible();
    await expect(showFullButton).toHaveAttribute("aria-expanded", "false");

    const foldedBox = await longMessage.boundingBox();
    expect(foldedBox).not.toBeNull();
    // 11rem (~176px) content + bubble padding + toggle button.
    expect(foldedBox!.height).toBeGreaterThan(176);
    expect(foldedBox!.height).toBeLessThan(290);

    await showFullButton.click();

    const showLessButton = longMessage.getByRole("button", {
      name: copy.showLess,
    });
    await expect(showLessButton).toBeVisible();
    await expect(showLessButton).toHaveAttribute("aria-expanded", "true");

    const expandedBox = await longMessage.boundingBox();
    expect(expandedBox).not.toBeNull();
    expect(expandedBox!.height).toBeGreaterThan(foldedBox!.height * 1.8);

    await showLessButton.click();
    await expect(showFullButton).toBeVisible();

    // The first user Message is a short Starter suggestion prompt: never folds.
    const shortMessage = page.getByRole("article", { name: copy.user }).first();
    await expect(
      shortMessage.getByRole("button", { name: copy.showFull }),
    ).toHaveCount(0);

    // Answers never fold, no matter how tall.
    await expect(
      page
        .getByRole("article", { name: copy.answer })
        .getByRole("button", { name: copy.showFull }),
    ).toHaveCount(0);
  });

  test(`leaves a slightly long user Message unfolded in /${locale}/chat`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/chat`);
    await page.getByRole("button", { name: copy.tryDemo }).click();

    const composer = page.getByRole("textbox", { name: copy.composer });
    await composer.fill(copy.slightlyLongLines);
    await composer.press("Enter");

    const userMessage = page.getByRole("article", { name: copy.user }).first();
    await expect(userMessage).toBeVisible();

    const box = await userMessage.boundingBox();
    expect(box).not.toBeNull();
    // Taller than 11rem (176px), but folding to 11rem would hide less than half.
    expect(box!.height).toBeGreaterThan(190);
    expect(box!.height).toBeLessThan(350);

    await expect(
      userMessage.getByRole("button", { name: copy.showFull }),
    ).toHaveCount(0);
  });
}
