/** The composer on a phone-sized touch screen, in Chromium and WebKit. */
import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});

const LOCALES = {
  en: {
    composer: "Message",
    send: "Send",
    stop: "Stop",
    queue: "Queue",
    removeQueued: "Remove",
    sendQueued: "Send queued",
    modelPicker: /^Model:/,
    effortPicker: /^Effort:/,
    edit: "Edit",
    save: "Save",
    cancel: "Cancel",
    editingMessage: "Editing message",
    editingQueued: "Editing queued message",
    scrollToBottom: "Scroll to bottom",
    newContent: "New content",
  },
  ar: {
    composer: "الرسالة",
    send: "إرسال",
    stop: "إيقاف",
    queue: "إضافة إلى الانتظار",
    removeQueued: "إزالة",
    sendQueued: "إرسال المنتظِرة",
    modelPicker: /^النموذج:/,
    effortPicker: /^الجهد:/,
    edit: "تعديل",
    save: "حفظ",
    cancel: "إلغاء",
    editingMessage: "تعديل رسالة مُرسَلة",
    editingQueued: "تعديل رسالة في الانتظار",
    scrollToBottom: "الانتقال إلى الأسفل",
    newContent: "محتوى جديد",
  },
};

/** Once it rests: a button that springs in is measured small on the way. */
const expectTouchTarget = async (button: Locator) => {
  await expect
    .poll(async () => {
      const box = await button.boundingBox();

      return Math.min(box?.width ?? 0, box?.height ?? 0);
    })
    .toBeGreaterThanOrEqual(44);
};

type Copy = (typeof LOCALES)["en"];

const seedSettings = (page: Page, settings: Record<string, unknown>) =>
  page.addInitScript((saved) => {
    window.localStorage.setItem(
      "sahm.ai-settings.v1",
      JSON.stringify({ state: { settings: saved }, version: 0 }),
    );
  }, settings);

const openEditor = async (page: Page, locale: string, copy: Copy) => {
  await page.goto(`/${locale}/chat`, { waitUntil: "domcontentloaded" });
  const composer = page.getByRole("textbox", { name: copy.composer });
  await expect(composer).toHaveAttribute("contenteditable", "true");

  return composer;
};

for (const [locale, copy] of Object.entries(LOCALES)) {
  test.describe(`phone composer in /${locale}/chat`, () => {
    test("stays one line with pickers hidden until tapped, and stays open with text", async ({
      page,
    }) => {
      await seedSettings(page, {
        mode: "live",
        provider: "google",
        apiKey: "test-key",
        model: "gemini-3.5-flash-lite",
        effort: "medium",
      });
      const composer = await openEditor(page, locale, copy);
      const modelPicker = page.getByRole("button", { name: copy.modelPicker });
      const effortPicker = page.getByRole("button", {
        name: copy.effortPicker,
      });

      const readMetrics = () =>
        composer.evaluate((box) => ({
          height: box.getBoundingClientRect().height,
          lineHeight: Number.parseFloat(getComputedStyle(box).lineHeight),
        }));

      await expect(modelPicker).toBeHidden();
      await expect(effortPicker).toBeHidden();
      const collapsed = await readMetrics();
      expect(collapsed.height).toBeLessThan(collapsed.lineHeight * 1.6);

      await composer.tap();
      await expect(composer).toBeFocused();
      await expect(modelPicker).toBeVisible();
      await expect(effortPicker).toBeVisible();
      const expanded = await readMetrics();
      expect(expanded.height).toBeGreaterThanOrEqual(expanded.lineHeight * 1.8);

      // Leaving focus while still empty collapses it again.
      await composer.blur();
      await expect(modelPicker).toBeHidden();
      const collapsedAgain = await readMetrics();
      expect(collapsedAgain.height).toBeLessThan(
        collapsedAgain.lineHeight * 1.6,
      );

      // With text in the draft, blurring keeps it open.
      await composer.tap();
      await page.keyboard.type("Draft text");
      await composer.blur();
      await expect(modelPicker).toBeVisible();
    });

    test("makes composer buttons and the buttons above it at least 44px on a touch screen", async ({
      page,
    }) => {
      await seedSettings(page, {
        mode: "live",
        provider: "google",
        apiKey: "test-key",
        model: "gemini-3.5-flash-lite",
        effort: "medium",
      });
      const composer = await openEditor(page, locale, copy);
      await composer.tap();

      await expectTouchTarget(page.getByRole("button", { name: copy.send }));
      await expectTouchTarget(
        page.getByRole("button", { name: copy.modelPicker }),
      );
      await expectTouchTarget(
        page.getByRole("button", { name: copy.effortPicker }),
      );

      // Switch to Demo mode to verify streaming Stop, Queue, and Queued message buttons.
      await seedSettings(page, { mode: "demo" });
      const demoComposer = await openEditor(page, locale, copy);
      await demoComposer.tap();
      await page.keyboard.type("Hello");
      await page.getByRole("button", { name: copy.send }).tap();

      const stopButton = page.getByRole("button", { name: copy.stop });
      await expect(stopButton).toBeVisible();
      await expectTouchTarget(stopButton);

      await demoComposer.tap();
      await page.keyboard.type("Follow-up");
      const queueButton = page.getByRole("button", { name: copy.queue });
      await expect(queueButton).toBeVisible();
      await expectTouchTarget(queueButton);
      await expectTouchTarget(stopButton);

      await queueButton.tap();
      const removeQueued = page.getByRole("button", {
        name: copy.removeQueued,
      });
      await expect(removeQueued).toBeVisible();
      await expectTouchTarget(removeQueued);

      await stopButton.tap();
      const sendQueued = page.getByRole("button", { name: copy.sendQueued });
      await expect(sendQueued).toBeVisible();
      await expectTouchTarget(sendQueued);
    });

    test("adds a line on Enter and sends only with the button on a touch screen", async ({
      page,
    }) => {
      await seedSettings(page, { mode: "demo" });
      const composer = await openEditor(page, locale, copy);
      let requestCount = 0;
      page.on("request", (request) => {
        if (request.url().endsWith("/api/chat")) {
          requestCount += 1;
        }
      });

      await composer.tap();
      await page.keyboard.type("First line");
      await page.keyboard.press("Enter");
      await page.keyboard.type("Second line");

      await expect(composer.locator("p")).toHaveCount(2);
      expect(requestCount).toBe(0);

      const chatRequest = page.waitForRequest("**/api/chat");
      await page.getByRole("button", { name: copy.send }).tap();
      const { messages } = (await chatRequest).postDataJSON() as {
        messages: { parts: { type: string; text?: string }[] }[];
      };
      const sent = messages
        .at(-1)
        ?.parts.find(({ type }) => type === "text")?.text;

      expect(sent).toBe("First line\nSecond line");
      await expect(composer).toHaveText("");
    });

    test("edits with 44px buttons, in a composer that stays open", async ({
      page,
    }) => {
      await seedSettings(page, { mode: "demo" });
      const composer = await openEditor(page, locale, copy);
      const edit = page.getByRole("button", { name: copy.edit, exact: true });
      const cancel = page.getByRole("button", { name: copy.cancel });
      const stop = page.getByRole("button", { name: copy.stop });

      /** Emptied and without focus, it would be one line if it weren't editing. */
      const expectOpenWhenEmptied = async (title: string) => {
        await composer.fill("");
        await composer.blur();
        await expect(composer).not.toBeFocused();
        await expect(page.getByText(title)).toBeVisible();
        await expect(cancel).toBeVisible();
        const lines = await composer.evaluate(
          (box) =>
            box.getBoundingClientRect().height /
            Number.parseFloat(getComputedStyle(box).lineHeight),
        );
        expect(lines).toBeGreaterThanOrEqual(1.8);
      };

      await composer.tap();
      await page.keyboard.type("Hello");
      await page.getByRole("button", { name: copy.send }).tap();
      await expect(stop).toBeVisible();
      await composer.tap();
      await page.keyboard.type("Follow-up");
      await page.getByRole("button", { name: copy.queue }).tap();

      // A Queued message, while the Answer streams.
      await expectTouchTarget(edit);
      await edit.tap();
      await expect(composer).toHaveText("Follow-up");
      const save = page.getByRole("button", { name: copy.save });
      await expectTouchTarget(save);
      await expectTouchTarget(cancel);
      await expectTouchTarget(stop);
      await page.keyboard.press("Enter");
      await page.keyboard.type("Another line");
      await expect(composer.locator("p")).toHaveCount(2);
      await expect(page.getByText(copy.editingQueued)).toBeVisible();
      await expectOpenWhenEmptied(copy.editingQueued);
      await cancel.tap();
      await expect(page.getByText(copy.editingQueued)).toBeHidden();

      // A sent Message, once nothing streams.
      await page
        .getByRole("button", { name: copy.removeQueued, exact: true })
        .tap();
      await stop.tap();
      await expectTouchTarget(edit);
      await edit.tap();
      await expect(composer).toHaveText("Hello");
      await expectTouchTarget(page.getByRole("button", { name: copy.send }));
      // Cancel is where Stop was, which ignores taps for half a second.
      await expectTouchTarget(cancel);
      await page.keyboard.press("Enter");
      await page.keyboard.type("Another line");
      await expect(composer.locator("p")).toHaveCount(2);
      await expectOpenWhenEmptied(copy.editingMessage);
      await expect(async () => {
        await cancel.tap();
        await expect(cancel).toBeHidden({ timeout: 200 });
      }).toPass();
    });

    test("gives the scroll-to-bottom button a 44px touch target", async ({
      page,
    }) => {
      await seedSettings(page, { mode: "demo" });
      const composer = await openEditor(page, locale, copy);
      const area = page.locator("[data-scroll-area]");

      /** A swipe's events, and then the scroll it would have caused. */
      const swipeDown = () =>
        area.evaluate((element) => {
          const touch = (type: string, clientY: number) => {
            const event = new Event(type, { bubbles: true });
            Object.defineProperty(event, "touches", {
              value: [{ clientX: 100, clientY }],
            });
            element.querySelector("article:last-of-type")!.dispatchEvent(event);
          };
          touch("touchstart", 100);
          touch("touchmove", 160);
          element.scrollTop -= 300;
        });

      await composer.tap();
      // Its Scripted answer is long, so it's still arriving after the swipe.
      await page.keyboard.type("How do React components work?");
      await page.getByRole("button", { name: copy.send }).tap();
      await expect
        .poll(
          () =>
            area.evaluate(
              (element) => element.scrollHeight - element.clientHeight,
            ),
          { timeout: 30_000 },
        )
        .toBeGreaterThan(400);
      await swipeDown();

      const newContent = page.getByRole("button", { name: copy.newContent });
      await expect(newContent).toBeVisible();
      await expectTouchTarget(newContent);

      // With nothing more arriving, it's the arrow alone.
      await page.getByRole("button", { name: copy.stop }).tap();
      await expect(page.getByRole("button", { name: copy.stop })).toBeHidden();
      await newContent.tap();
      await expect(newContent).toBeHidden();
      await swipeDown();

      const arrow = page.getByRole("button", { name: copy.scrollToBottom });
      await expect(arrow).toBeVisible();
      await expectTouchTarget(arrow);
    });

    test("stays above the on-screen keyboard and clears the safe area", async ({
      page,
    }) => {
      await seedSettings(page, { mode: "demo" });
      await page.addInitScript(() => {
        const target = new EventTarget();
        const state = {
          height: window.innerHeight,
          offsetTop: 0,
          scale: 1,
        };
        const fakeViewport = Object.defineProperties(target, {
          height: { get: () => state.height },
          offsetTop: { get: () => state.offsetTop },
          scale: { get: () => state.scale },
          width: { get: () => window.innerWidth },
          offsetLeft: { get: () => 0 },
          pageLeft: { get: () => 0 },
          pageTop: { get: () => 0 },
        });
        Object.defineProperty(window, "visualViewport", {
          configurable: true,
          get: () => fakeViewport,
        });
        (
          window as unknown as {
            __setKeyboardHeight: (keyboardHeight: number) => void;
          }
        ).__setKeyboardHeight = (keyboardHeight: number) => {
          state.height = window.innerHeight - keyboardHeight;
          fakeViewport.dispatchEvent(new Event("resize"));
        };
      });

      const composer = await openEditor(page, locale, copy);
      const viewportContent = await page
        .locator('meta[name="viewport"]')
        .getAttribute("content");

      expect(viewportContent).toContain("interactive-widget=resizes-content");
      expect(viewportContent).toContain("viewport-fit=cover");

      const form = page.locator("form");
      const before = await form.boundingBox();
      expect(before).not.toBeNull();

      await composer.tap();
      await page.evaluate(() =>
        (
          window as unknown as {
            __setKeyboardHeight: (height: number) => void;
          }
        ).__setKeyboardHeight(300),
      );

      await expect
        .poll(async () => {
          const box = await form.boundingBox();
          return box ? box.y + box.height : Infinity;
        })
        .toBeLessThanOrEqual(844 - 300);

      await page.evaluate(() =>
        (
          window as unknown as {
            __setKeyboardHeight: (height: number) => void;
          }
        ).__setKeyboardHeight(0),
      );

      await expect
        .poll(async () => {
          const box = await form.boundingBox();
          return box ? box.y + box.height : 0;
        })
        .toBeGreaterThan(844 - 60);
    });
  });
}
