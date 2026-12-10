/** Folding of long user Messages in the built app, in both UI locales. */
import { expect, test } from "@playwright/test";

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    composer: "Message",
    user: "You",
    answer: "Answer",
    stop: "Stop",
    regenerate: "Regenerate",
    showFull: "Show full message",
    showLess: "Show less",
    shortMessage: "Explain the quadratic formula briefly.",
    slightlyLongMessage: Array.from(
      { length: 9 },
      (_, index) => `Line ${index + 1} of a slightly long question.`,
    ).join("\n"),
    longMessage: [
      ...Array.from(
        { length: 24 },
        (_, index) => `Line ${index + 1} of a very long pasted message.`,
      ),
      "Read the [hidden reference](https://example.com) at the end.",
    ].join("\n"),
    hiddenLinkName: "hidden reference",
    longConversationStart: "I'm rewriting our team's chat screen",
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    composer: "الرسالة",
    user: "أنت",
    answer: "الإجابة",
    stop: "إيقاف",
    regenerate: "إعادة التوليد",
    showFull: "عرض الرسالة كاملة",
    showLess: "عرض أقل",
    shortMessage: "اشرح الدالة باختصار.",
    slightlyLongMessage: Array.from(
      { length: 8 },
      (_, index) => `السطر ${index + 1} من سؤال متوسط الطول.`,
    ).join("\n"),
    longMessage: [
      ...Array.from(
        { length: 22 },
        (_, index) => `السطر ${index + 1} من رسالة طويلة جداً ملصوقة هنا.`,
      ),
      "اقرأ [المرجع المخفي](https://example.com) في نهاية الرسالة.",
    ].join("\n"),
    hiddenLinkName: "المرجع المخفي",
    longConversationStart: "أعيد حالياً كتابة شاشة المحادثة",
  },
} as const;

for (const [locale, copy] of Object.entries(LOCALES)) {
  test(`folds long user Messages, keeps place, opens on hidden focus, and leaves short/slightly-long Messages and Answers unfolded in /${locale}/chat`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/chat`);
    await page.getByRole("button", { name: copy.tryDemo }).click();

    const composer = page.getByRole("textbox", { name: copy.composer });
    const send = async (text: string) => {
      await composer.fill(text);
      await composer.press("Enter");
    };

    // 1. Short user Message: never folds.
    await send(copy.shortMessage);
    const userMessages = page.getByRole("article", { name: copy.user });
    const shortMessage = userMessages.nth(0);
    await expect(shortMessage).toBeVisible();
    await expect(
      shortMessage.getByRole("button", { name: copy.showFull }),
    ).toHaveCount(0);

    // Wait for the first Answer to finish so the scroll area has content above
    // the long user Message and we can also verify Answers never fold.
    await expect(
      page.getByRole("button", { name: copy.regenerate }),
    ).toBeVisible({ timeout: 45_000 });
    await expect(
      page
        .getByRole("article", { name: copy.answer })
        .getByRole("button", { name: copy.showFull }),
    ).toHaveCount(0);

    // 2. Slightly long user Message (> 11rem, < 22rem): never folds.
    await send(copy.slightlyLongMessage);
    const slightlyLongMessage = userMessages.nth(1);
    await expect(slightlyLongMessage).toBeVisible();

    const slightlyLongBox = await slightlyLongMessage.boundingBox();
    expect(slightlyLongBox).not.toBeNull();
    expect(slightlyLongBox!.height).toBeGreaterThan(190);
    expect(slightlyLongBox!.height).toBeLessThan(350);
    await expect(
      slightlyLongMessage.getByRole("button", { name: copy.showFull }),
    ).toHaveCount(0);

    // Stop the in-flight Answer so the next Message sends right away instead of queueing.
    await page.getByRole("button", { name: copy.stop }).click();
    await expect(page.getByRole("button", { name: copy.stop })).toHaveCount(0);

    // 3. Long user Message (> 22rem): folds to ~11rem behind "Show full message".
    await send(copy.longMessage);
    const longMessage = userMessages.nth(2);
    const showFullButton = longMessage.getByRole("button", {
      name: copy.showFull,
    });
    const showLessButton = longMessage.getByRole("button", {
      name: copy.showLess,
    });

    await expect(showFullButton).toBeVisible();
    await expect(showFullButton).toHaveAttribute("aria-expanded", "false");

    const foldedBox = await longMessage.boundingBox();
    expect(foldedBox).not.toBeNull();
    // 11rem (~176px) content + bubble padding + toggle button.
    expect(foldedBox!.height).toBeGreaterThan(176);
    expect(foldedBox!.height).toBeLessThan(290);

    // Stop the Answer first: the chat follows it, which would move the
    // Conversation under these measurements. Retried, because a click this soon
    // after the last Stop is ignored.
    await expect(async () => {
      await page
        .getByRole("button", { name: copy.stop })
        .click({ timeout: 1000 });
      await expect(
        page.getByRole("button", { name: copy.regenerate }),
      ).toBeVisible({ timeout: 1000 });
    }).toPass();

    // Keep the reader's place when opening.
    await longMessage.evaluate((element) => {
      const scroller = element.closest(".overflow-y-auto");

      if (!scroller) {
        return;
      }
      const scrollerRect = scroller.getBoundingClientRect();
      const elementRect = element.getBoundingClientRect();

      scroller.scrollTop += elementRect.top - scrollerRect.top - 120;
    });

    const topBeforeExpand = (await longMessage.boundingBox())!.y;

    await showFullButton.click();
    await expect(showLessButton).toBeVisible();
    await expect(showLessButton).toHaveAttribute("aria-expanded", "true");

    const expandedBox = await longMessage.boundingBox();
    expect(expandedBox).not.toBeNull();
    expect(expandedBox!.height).toBeGreaterThan(foldedBox!.height * 1.8);
    expect(Math.abs(expandedBox!.y - topBeforeExpand)).toBeLessThanOrEqual(2);

    // Keep the reader's place when closing after scrolling past the Message's top.
    await showLessButton.evaluate((button) => {
      const scroller = button.closest(".overflow-y-auto");

      if (!scroller) {
        return;
      }
      const scrollerRect = scroller.getBoundingClientRect();
      const buttonRect = button.getBoundingClientRect();

      scroller.scrollTop += buttonRect.top - scrollerRect.top - 420;
    });

    const buttonYBeforeCollapse = (await showLessButton.boundingBox())!.y;

    await showLessButton.click();
    await expect(showFullButton).toBeVisible();

    const buttonYAfterCollapse = (await showFullButton.boundingBox())!.y;
    expect(
      Math.abs(buttonYAfterCollapse - buttonYBeforeCollapse),
    ).toBeLessThanOrEqual(2);

    // 4. Moving keyboard focus into the hidden part opens the fold.
    const hiddenLink = longMessage.getByRole("link", {
      name: copy.hiddenLinkName,
    });
    await hiddenLink.focus();

    await expect(showLessButton).toBeVisible();
    await expect(showLessButton).toHaveAttribute("aria-expanded", "true");
    await expect(hiddenLink).toBeFocused();
  });

  test(`folds long user Messages on /${locale}/long-conversation`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/long-conversation`);
    await page.getByRole("button", { name: copy.tryDemo }).click();

    const longMessage = page
      .locator(`article[aria-label="${copy.user}"]`)
      .filter({ hasText: copy.longConversationStart })
      .last();
    // Only the Messages near the view are drawn, so scroll back to one.
    const area = page.locator("[data-scroll-area]");
    await area.hover();
    await expect(async () => {
      await page.mouse.wheel(0, -600);
      expect(await longMessage.count()).toBe(1);
    }).toPass({ intervals: [100], timeout: 30_000 });

    await expect(
      longMessage.getByRole("button", { name: copy.showFull }),
    ).toBeVisible();
    await expect(
      page
        .locator(`article[aria-label="${copy.answer}"]`)
        .getByRole("button", { name: copy.showFull }),
    ).toHaveCount(0);
  });
}
