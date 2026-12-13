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
    dirSign: 1,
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
    dirSign: -1,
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

/** Watches minimum opacity on `[data-chat-header]` and `[data-locale-chrome]`. */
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

/**
 * Samples `[data-composer-action-icon]` across frames to prove the snappy scale
 * and opacity morph actually runs during a primary button transition.
 */
const startIconMorphSampler = (page: Page) =>
  page.evaluate(() => {
    const sample = {
      minOpacity: 1,
      minScale: 1,
      isRunning: true,
    };
    const root = document.querySelector("[data-composer-buttons]");

    const tick = () => {
      if (root) {
        for (const icon of root.querySelectorAll(
          "[data-composer-action-icon]",
        )) {
          const style = getComputedStyle(icon);
          const opacity = Number.parseFloat(style.opacity);
          if (opacity < sample.minOpacity) {
            sample.minOpacity = opacity;
          }
          if (style.transform !== "none") {
            const scaleX = Math.abs(new DOMMatrixReadOnly(style.transform).a);
            if (scaleX < sample.minScale) {
              sample.minScale = scaleX;
            }
          }
        }
      }
      if (sample.isRunning) {
        requestAnimationFrame(tick);
      }
    };

    (
      window as unknown as {
        __iconMorphSample: typeof sample;
      }
    ).__iconMorphSample = sample;
    requestAnimationFrame(tick);
  });

const stopIconMorphSampler = (page: Page) =>
  page.evaluate(() => {
    const sample = (
      window as unknown as {
        __iconMorphSample: {
          minOpacity: number;
          minScale: number;
          isRunning: boolean;
        };
      }
    ).__iconMorphSample;
    sample.isRunning = false;

    return { minOpacity: sample.minOpacity, minScale: sample.minScale };
  });

/**
 * Samples `[data-composer-side-stop]` across frames to prove it slides from and
 * toward inline-end (`dirSign`) with opacity and horizontal translation.
 */
const startSideStopSampler = (page: Page, dirSign: 1 | -1) =>
  page.evaluate((sign) => {
    const sample = {
      minOpacity: 1,
      peakInlineX: 0,
      isRunning: true,
    };

    const tick = () => {
      const node = document.querySelector("[data-composer-side-stop]");
      if (node) {
        const style = getComputedStyle(node);
        const opacity = Number.parseFloat(style.opacity);
        if (opacity < sample.minOpacity) {
          sample.minOpacity = opacity;
        }
        if (style.transform !== "none") {
          const inlineX = new DOMMatrixReadOnly(style.transform).m41 * sign;
          if (inlineX > sample.peakInlineX) {
            sample.peakInlineX = inlineX;
          }
        }
      }
      if (sample.isRunning) {
        requestAnimationFrame(tick);
      }
    };

    (
      window as unknown as {
        __sideStopSample: typeof sample;
      }
    ).__sideStopSample = sample;
    requestAnimationFrame(tick);
  }, dirSign);

const stopSideStopSampler = (page: Page) =>
  page.evaluate(() => {
    const sample = (
      window as unknown as {
        __sideStopSample: {
          minOpacity: number;
          peakInlineX: number;
          isRunning: boolean;
        };
      }
    ).__sideStopSample;
    sample.isRunning = false;

    return { minOpacity: sample.minOpacity, peakInlineX: sample.peakInlineX };
  });

const getBox = async (target: Locator) => (await target.boundingBox())!;

for (const locale of ["en", "ar"] as const) {
  const copy = LOCALES[locale];

  test.describe(`composer moments in /${locale}/chat`, () => {
    test("morphs Send to Stop while streaming, slides Stop out beside Queue, and returns to Send", async ({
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

      // Send → Stop: prove the icon morph animates and the Stop icon appears immediately.
      await startIconMorphSampler(page);
      await page.keyboard.press("Enter");

      const stopButton = page.getByRole("button", { name: copy.stop });
      await expect(stopButton).toBeVisible();
      await expect(
        stopButton.locator('[data-composer-action-icon="stop"]'),
      ).toBeVisible();
      expect(
        await stopButton.evaluate(
          (node, primary) => node === primary,
          primaryHandle,
        ),
      ).toBe(true);
      await expect(
        stopButton.locator('[data-composer-action-icon="stop"]'),
      ).toHaveCSS("opacity", "1");
      const toStopMorph = await stopIconMorphSampler(page);
      expect(toStopMorph.minOpacity).toBeLessThan(0.95);
      expect(toStopMorph.minScale).toBeLessThan(0.95);

      // Typing while streaming: Queue icon morphs in and side Stop slides out from inline-end.
      await composer.click();
      await startSideStopSampler(page, copy.dirSign);
      await page.keyboard.type(copy.queuedDraft);

      const queueButton = page.getByRole("button", { name: copy.queue });
      const sideStop = page.locator("[data-composer-side-stop]");
      await expect(queueButton).toBeVisible();
      await expect(
        queueButton.locator('[data-composer-action-icon="queue"]'),
      ).toBeVisible();
      await expect(sideStop).toBeVisible();
      expect(
        await queueButton.evaluate(
          (node, primary) => node === primary,
          primaryHandle,
        ),
      ).toBe(true);

      // Side Stop settles on inline-start of Queue (left in LTR, right in RTL).
      await expect(sideStop).toHaveCSS("opacity", "1");
      await expect
        .poll(async () => {
          const sideBox = await getBox(sideStop);
          const queueBox = await getBox(queueButton);

          return (queueBox.x - sideBox.x) * copy.dirSign;
        })
        .toBeGreaterThan(20);
      const sideStopEnter = await stopSideStopSampler(page);
      expect(sideStopEnter.minOpacity).toBeLessThan(0.95);
      expect(sideStopEnter.peakInlineX).toBeGreaterThan(2);

      // Queueing clears the draft and slides side Stop back toward inline-end.
      await startSideStopSampler(page, copy.dirSign);
      await queueButton.click();
      await expect(composer).toHaveText("");
      await expect(sideStop).toHaveCount(0);
      const sideStopExit = await stopSideStopSampler(page);
      expect(sideStopExit.minOpacity).toBeLessThan(0.95);
      expect(sideStopExit.peakInlineX).toBeGreaterThan(2);
      await expect(page.getByRole("button", { name: copy.stop })).toBeVisible();

      // Stop → Send: prove the return icon morph animates in the same primary button.
      await startIconMorphSampler(page);
      await page.getByRole("button", { name: copy.stop }).click();
      await expect(sendButton).toBeVisible();
      await expect(
        sendButton.locator('[data-composer-action-icon="send"]'),
      ).toHaveCSS("opacity", "1");
      const toSendMorph = await stopIconMorphSampler(page);
      expect(toSendMorph.minOpacity).toBeLessThan(0.95);
      expect(toSendMorph.minScale).toBeLessThan(0.95);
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

    test("makes the button morph, Stop exit and successive locale switches instant under reduced motion", async ({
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
      await expect(
        stopButton.locator('[data-composer-action-icon="stop"]'),
      ).toHaveCSS("opacity", "1");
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

      // First locale switch under reduced motion: instant, no opacity dip.
      await startOpacitySampler(page);
      await page.getByRole("button", { name: copy.switchToOther }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", copy.other);
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const firstSwitch = await stopOpacitySampler(page);
      expect(firstSwitch.headerMin).toBe(1);
      expect(firstSwitch.chromeMin).toBe(1);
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

      // Second successive locale switch back under reduced motion: also instant.
      await startOpacitySampler(page);
      await page.getByRole("button", { name: copy.switchBack }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const secondSwitch = await stopOpacitySampler(page);
      expect(secondSwitch.headerMin).toBe(1);
      expect(secondSwitch.chromeMin).toBe(1);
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

      // Draft survived both switches; queueing removes side Stop immediately with no exit animation.
      await expect(page.getByRole("textbox")).toHaveText(copy.draft);
      await page.getByRole("button", { name: copy.queue }).click();
      await expect(sideStop).toHaveCount(0);
      await expect(
        page
          .getByRole("button", { name: copy.stop })
          .locator('[data-composer-action-icon="stop"]'),
      ).toHaveCSS("opacity", "1");
      expect(
        await buttons.evaluate(
          (element) => element.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0);

      // Stopping returns Send immediately with no running animations.
      await page.getByRole("button", { name: copy.stop }).click();
      await expect(
        page.getByRole("button", { name: copy.send, exact: true }),
      ).toBeVisible();
      expect(
        await buttons.evaluate(
          (element) => element.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0);
    });
  });
}
