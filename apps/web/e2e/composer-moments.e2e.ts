/**
 * Signature moments on the composer and UI locale switch in the built app:
 * - Send morphs into Stop while an Answer streams, into Queue with a slide-out
 *   Stop when text is typed, and returns to Send afterwards.
 * - Switching the UI locale plays a micro opacity soften on the chrome while
 *   keeping the draft, focus and streaming Answer in place (ADR 0010).
 * - Under `prefers-reduced-motion: reduce`, both changes are instant.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    composer: "Message",
    send: "Send",
    stop: "Stop",
    queue: "Queue",
    answer: "Answer",
    other: "ar" as const,
    switchToOther: /العربية/,
    switchBack: /English/,
    question: "How do React components work?",
    draft: "keep this draft in place",
    queuedDraft: "follow up while streaming",
    isRtl: false,
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    composer: "الرسالة",
    send: "إرسال",
    stop: "إيقاف",
    queue: "إضافة إلى الانتظار",
    answer: "الإجابة",
    other: "en" as const,
    switchToOther: /English/,
    switchBack: /العربية/,
    question: "اكتب دالة TypeScript لعكس نص عربي وإنجليزي مختلط واشرحها",
    draft: "احفظ هذه المسودة كما هي",
    queuedDraft: "سؤال تالٍ أثناء البث",
    isRtl: true,
  },
} as const;

type Locale = keyof typeof LOCALES;

const openChat = async (page: Page, locale: Locale) => {
  const copy = LOCALES[locale];
  await page.goto(`/${locale}/chat`);
  await page.getByRole("button", { name: copy.tryDemo }).click();
  const composer = page.getByRole("textbox", { name: copy.composer });
  await expect(composer).toHaveAttribute("contenteditable", "true");

  return composer;
};

/** Starts watching minimum opacity on `[data-chat-header]` and `[data-locale-chrome]`. */
const startOpacitySampler = (page: Page) =>
  page.evaluate(() => {
    const sample = {
      headerMin: 1,
      chromeMin: 1,
      isRunning: true,
    };
    const header = document.querySelector("[data-chat-header]");
    const chrome = document.querySelector("[data-locale-chrome]");

    const tick = () => {
      if (header) {
        const value = Number.parseFloat(getComputedStyle(header).opacity);
        if (value < sample.headerMin) {
          sample.headerMin = value;
        }
      }
      if (chrome) {
        const value = Number.parseFloat(getComputedStyle(chrome).opacity);
        if (value < sample.chromeMin) {
          sample.chromeMin = value;
        }
      }
      if (sample.isRunning) {
        requestAnimationFrame(tick);
      }
    };

    (
      window as unknown as {
        __localeOpacitySample: typeof sample;
      }
    ).__localeOpacitySample = sample;
    requestAnimationFrame(tick);
  });

const stopOpacitySampler = (page: Page) =>
  page.evaluate(() => {
    const sample = (
      window as unknown as {
        __localeOpacitySample: {
          headerMin: number;
          chromeMin: number;
          isRunning: boolean;
        };
      }
    ).__localeOpacitySample;
    sample.isRunning = false;

    return { headerMin: sample.headerMin, chromeMin: sample.chromeMin };
  });

const getBox = async (target: Locator) => (await target.boundingBox())!;

for (const locale of ["en", "ar"] as const) {
  const copy = LOCALES[locale];

  test.describe(`composer moments in /${locale}/chat`, () => {
    test("morphs Send to Stop while streaming, reveals Queue with side Stop, and returns to Send", async ({
      page,
    }) => {
      const composer = await openChat(page, locale);
      const sendButton = page.getByRole("button", {
        name: copy.send,
        exact: true,
      });
      const primaryHandle = await sendButton.elementHandle();
      expect(primaryHandle).not.toBeNull();

      await composer.click();
      await page.keyboard.type(copy.question);
      await page.keyboard.press("Enter");

      // Send becomes Stop in the same primary button element.
      const stopButton = page.getByRole("button", { name: copy.stop });
      await expect(stopButton).toBeVisible();
      expect(
        await stopButton.evaluate(
          (node, primary) => node === primary,
          primaryHandle,
        ),
      ).toBe(true);

      // Typing while streaming turns primary into Queue and slides out Stop on inline-start.
      await composer.click();
      await page.keyboard.type(copy.queuedDraft);

      const queueButton = page.getByRole("button", { name: copy.queue });
      const sideStop = page.locator("[data-composer-side-stop]");
      await expect(queueButton).toBeVisible();
      await expect(sideStop).toBeVisible();
      expect(
        await queueButton.evaluate(
          (node, primary) => node === primary,
          primaryHandle,
        ),
      ).toBe(true);

      // Side Stop sits on inline-start of Queue (left in LTR, right in RTL).
      await expect
        .poll(async () => {
          const sideBox = await getBox(sideStop);
          const queueBox = await getBox(queueButton);

          return copy.isRtl ? sideBox.x - queueBox.x : queueBox.x - sideBox.x;
        })
        .toBeGreaterThan(20);

      // Queueing clears the draft and returns Stop to the primary button.
      await queueButton.click();
      await expect(composer).toHaveText("");
      await expect(sideStop).toBeHidden();
      await expect(page.getByRole("button", { name: copy.stop })).toBeVisible();

      // Stopping returns the primary button to Send, still the same element.
      await page.getByRole("button", { name: copy.stop }).click();
      await expect(sendButton).toBeVisible();
      expect(
        await sendButton.evaluate(
          (node, primary) => node === primary,
          primaryHandle,
        ),
      ).toBe(true);
    });

    test("animates a UI locale switch while keeping the draft, focus and streaming Answer", async ({
      page,
    }) => {
      const composer = await openChat(page, locale);
      await composer.click();
      await page.keyboard.type(copy.question);
      await page.keyboard.press("Enter");

      const answer = page.getByRole("article", { name: copy.answer }).last();
      await expect(answer).toBeVisible();
      await expect
        .poll(async () => (await answer.innerText()).length, {
          timeout: 15_000,
        })
        .toBeGreaterThan(20);

      await composer.click();
      await page.keyboard.type(copy.draft);
      const lengthBefore = (await answer.innerText()).length;
      const answerHandle = await answer.elementHandle();
      const switcher = page.getByRole("button", { name: copy.switchToOther });
      const switcherHandle = await switcher.elementHandle();

      await startOpacitySampler(page);
      await switcher.click();

      const otherCopy = LOCALES[copy.other];
      await expect(page).toHaveURL(new RegExp(`/${copy.other}/chat`));
      await expect(page.locator("html")).toHaveAttribute("lang", copy.other);

      // Wait for the micro soften (150ms) to settle back to 1.
      await expect(page.locator("[data-chat-header]")).toHaveCSS(
        "opacity",
        "1",
      );
      await expect(page.locator("[data-locale-chrome]")).toHaveCSS(
        "opacity",
        "1",
      );
      const sample = await stopOpacitySampler(page);

      // The chrome visibly softened during the switch.
      expect(sample.headerMin).toBeLessThan(0.95);
      expect(sample.chromeMin).toBeLessThan(0.95);

      // Draft, focus and streaming Answer all survived without remounting.
      await expect(page.getByRole("textbox")).toHaveText(copy.draft);
      const switcherAfter = page.getByRole("button", { name: copy.switchBack });
      await expect(switcherAfter).toBeFocused();
      expect(
        await switcherAfter.evaluate(
          (node, before) => node === before,
          switcherHandle,
        ),
      ).toBe(true);
      expect(await answerHandle!.evaluate((node) => node.isConnected)).toBe(
        true,
      );
      await expect
        .poll(
          async () =>
            (
              await page
                .getByRole("article", { name: otherCopy.answer })
                .last()
                .innerText()
            ).length,
          { timeout: 15_000 },
        )
        .toBeGreaterThan(lengthBefore);
    });

    test("makes both the button morph and the locale switch instant under reduced motion", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const composer = await openChat(page, locale);
      const buttons = page.locator("[data-composer-buttons]");

      await composer.click();
      await page.keyboard.type(copy.question);
      await page.keyboard.press("Enter");

      const stopButton = page.getByRole("button", { name: copy.stop });
      await expect(stopButton).toBeVisible();
      expect(
        await buttons.evaluate(
          (element) => element.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0);

      // Type text so Queue + side Stop appear instantly with no running animations.
      await composer.click();
      await page.keyboard.type(copy.draft);
      await expect(
        page.getByRole("button", { name: copy.queue }),
      ).toBeVisible();
      const sideStop = page.locator("[data-composer-side-stop]");
      await expect(sideStop).toBeVisible();
      await expect(sideStop).toHaveCSS("opacity", "1");
      await expect(sideStop).toHaveCSS("transform", "none");
      expect(
        await buttons.evaluate(
          (element) => element.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0);

      // Switch locale under reduced motion: no opacity dip and no running animations.
      await startOpacitySampler(page);
      await page.getByRole("button", { name: copy.switchToOther }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", copy.other);
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const sample = await stopOpacitySampler(page);

      expect(sample.headerMin).toBe(1);
      expect(sample.chromeMin).toBe(1);
      expect(
        await page
          .locator("[data-chat-header]")
          .evaluate((element) => element.getAnimations().length),
      ).toBe(0);
      expect(
        await page
          .locator("[data-locale-chrome]")
          .evaluate((element) => element.getAnimations().length),
      ).toBe(0);

      // Draft survived and Stop returns Send with no running animations.
      const otherCopy = LOCALES[copy.other];
      await expect(page.getByRole("textbox")).toHaveText(copy.draft);
      await page.getByRole("button", { name: otherCopy.stop }).click();
      await expect(
        page.getByRole("button", { name: otherCopy.send, exact: true }),
      ).toBeVisible();
      expect(
        await buttons.evaluate(
          (element) => element.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0);
    });
  });
}
