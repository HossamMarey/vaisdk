/** The composer on a phone-sized touch screen, in Chromium and WebKit. */
import { expect, test, type Page } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});

const LOCALES = {
  en: {
    composer: "Message",
    send: "Send",
    modelPicker: /^Model:/,
    effortPicker: /^Effort:/,
  },
  ar: {
    composer: "الرسالة",
    send: "إرسال",
    modelPicker: /^النموذج:/,
    effortPicker: /^الجهد:/,
  },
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
  });
}
