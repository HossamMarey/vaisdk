/**
 * The Mascot's switch in the AI settings, in the built app. The key check is
 * answered here, so Live mode can be chosen without a Provider.
 */
import { expect, test, type Page } from "@playwright/test";

// The Mascot is hidden until its Rive art lands (#112), so these run against the
// server that shows the placeholder.
test.use({ baseURL: `http://localhost:${process.env.MASCOT_SERVER_PORT}` });

const LOCALES = {
  en: {
    composer: "Message",
    settings: "AI settings",
    mascot: "Mascot",
    description: "A small hoopoe on the message box that reacts to you.",
    save: "Save and start",
    removeKey: "Remove key",
    close: "Close",
    demo: "Demo mode",
  },
  ar: {
    composer: "الرسالة",
    settings: "إعدادات الذكاء الاصطناعي",
    mascot: "الهدهد",
    description: "هدهد صغير فوق مربع الكتابة يتفاعل معك.",
    save: "احفظ وابدأ",
    removeKey: "إزالة المفتاح",
    close: "إغلاق",
    demo: "الوضع التجريبي",
  },
} as const;

type Locale = keyof typeof LOCALES;

const STORAGE_KEY = "sahm.ai-settings.v1";

const TRY_DEMO = /^(Try demo mode|جرّب الوضع التجريبي)$/;

const getMascot = (page: Page) => page.locator("[data-mascot]");

const saveState = (page: Page, state: object) =>
  page.addInitScript(
    ([key, saved]) => window.localStorage.setItem(key!, saved!),
    [STORAGE_KEY, JSON.stringify({ state, version: 0 })],
  );

/** Ready once the editor is in, which is after the settings are read. */
const waitForChat = (page: Page, locale: Locale) =>
  expect(
    page.getByRole("textbox", { name: LOCALES[locale].composer }),
  ).toHaveAttribute("contenteditable", "true");

const openSettings = async (page: Page, locale: Locale) => {
  const copy = LOCALES[locale];
  await page.getByRole("button", { name: copy.settings, exact: true }).click();

  return page.getByRole("dialog", { name: copy.settings });
};

for (const locale of ["en", "ar"] as const) {
  const copy = LOCALES[locale];

  test.describe(`the Mascot's switch in /${locale}/chat`, () => {
    test("hides it at once, and it stays off after a reload and a mode change", async ({
      page,
    }) => {
      await page.route("**/api/key-check", (route) =>
        route.fulfill({ json: { isValid: true } }),
      );
      await page.goto(`/${locale}/chat`, { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: TRY_DEMO }).click();
      await waitForChat(page, locale);
      await expect(getMascot(page)).toBeVisible();

      let dialog = await openSettings(page, locale);
      const toggle = dialog.getByRole("switch", { name: copy.mascot });
      await expect(toggle).toBeChecked();
      await expect(toggle).toHaveAccessibleDescription(copy.description);
      await toggle.click();

      // Gone while the dialog is still open.
      await expect(toggle).not.toBeChecked();
      await expect(getMascot(page)).toHaveCount(0);

      await page.reload({ waitUntil: "domcontentloaded" });
      await waitForChat(page, locale);
      await expect(getMascot(page)).toHaveCount(0);

      // To Live mode.
      dialog = await openSettings(page, locale);
      await dialog.locator("input").fill("a-made-up-key");
      await dialog.getByRole("button", { name: copy.save }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByText(copy.demo, { exact: true })).toBeHidden();
      await expect(getMascot(page)).toHaveCount(0);

      // And back to Demo mode.
      dialog = await openSettings(page, locale);
      await dialog.getByRole("button", { name: copy.removeKey }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByText(copy.demo, { exact: true })).toBeVisible();
      await expect(getMascot(page)).toHaveCount(0);

      dialog = await openSettings(page, locale);
      const off = dialog.getByRole("switch", { name: copy.mascot });
      await expect(off).not.toBeChecked();
      // By keyboard, it comes back.
      await off.press("Space");
      await expect(off).toBeChecked();
      await dialog.getByRole("button", { name: copy.close }).click();
      await expect(getMascot(page)).toBeVisible();
    });

    test("is on for settings saved before there was one", async ({ page }) => {
      await saveState(page, { settings: { mode: "demo" } });
      await page.goto(`/${locale}/chat`, { waitUntil: "domcontentloaded" });
      await waitForChat(page, locale);

      await expect(getMascot(page)).toBeVisible();
      // The saved choice was read: no welcome dialog.
      await expect(page.getByRole("dialog")).toHaveCount(0);
      const dialog = await openSettings(page, locale);
      await expect(
        dialog.getByRole("switch", { name: copy.mascot }),
      ).toBeChecked();
    });

    test("is never seen once turned off, from the first frame", async ({
      page,
    }) => {
      await saveState(page, {
        settings: { mode: "demo" },
        mascotEnabled: false,
      });
      // With the app's scripts held back, only the server's HTML, its CSS and
      // the inline script in <head> are at work.
      let release: () => void = () => {};
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/_next/static/**/*.js", async (route) => {
        await released;
        await route.continue();
      });
      await page.goto(`/${locale}/chat`, { waitUntil: "commit" });

      await expect(getMascot(page)).toBeAttached();
      await expect(getMascot(page)).toBeHidden();

      release();
      // React has the setting now, and takes it out.
      await waitForChat(page, locale);
      await expect(getMascot(page)).toHaveCount(0);
    });

    test("switches at once under reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/${locale}/chat`, { waitUntil: "domcontentloaded" });
      // The first visit opens the dialog by itself.
      const toggle = page
        .getByRole("dialog", { name: copy.settings })
        .getByRole("switch", { name: copy.mascot });

      for (const part of [toggle, toggle.locator("> *")]) {
        await expect(part).toHaveCSS("transition-property", "none");
      }
    });
  });
}

for (const locale of ["en", "ar"] as const) {
  test.describe(`the Mascot in /${locale}/chat without JavaScript`, () => {
    test.use({ javaScriptEnabled: false });

    test("is there, in the server's HTML", async ({ page }) => {
      await page.goto(`/${locale}/chat`);

      await expect(getMascot(page)).toBeVisible();
    });
  });
}
