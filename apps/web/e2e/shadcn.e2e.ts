/**
 * The type a shadcn component takes from its language, in the built app, where
 * the CSS is real.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";

/** `label` in DESIGN.md, which is what `text-xs` draws. */
const LATIN = { fontSize: 13, lineHeight: 13 * 1.35 };
/** `label-ar`. */
const ARABIC = { fontSize: 14, lineHeight: 14 * 1.55 };

const LOCALES = {
  en: {
    badge: "Demo mode",
    find: "Find in conversation",
    settings: "AI settings",
    composer: "Message",
    send: "Send",
    edit: "Edit",
    copy: "Copy",
    regenerate: "Regenerate",
    type: LATIN,
    otherLang: "ar",
    otherType: ARABIC,
  },
  ar: {
    badge: "الوضع التجريبي",
    find: "البحث في المحادثة",
    settings: "إعدادات الذكاء الاصطناعي",
    composer: "الرسالة",
    send: "إرسال",
    edit: "تعديل",
    copy: "نسخ",
    regenerate: "إعادة التوليد",
    type: ARABIC,
    otherLang: "en",
    otherType: LATIN,
  },
};

const saveSettings = (page: Page, settings: object) =>
  page.addInitScript(
    (saved) => window.localStorage.setItem("sahm.ai-settings.v1", saved),
    JSON.stringify({ state: { settings }, version: 0 }),
  );

const expectType = async (
  target: Locator,
  { fontSize, lineHeight }: typeof LATIN,
) => {
  await expect(target).toHaveCSS("font-size", `${fontSize}px`);
  expect(
    await target.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).lineHeight),
    ),
  ).toBeCloseTo(lineHeight, 1);
};

for (const [locale, expected] of Object.entries(LOCALES)) {
  test(`the badge takes the type of its nearest lang in /${locale}/chat`, async ({
    page,
  }) => {
    await saveSettings(page, { mode: "demo" });
    await page.goto(`/${locale}/chat`);
    const badge = page.getByText(expected.badge, { exact: true });

    await expectType(badge, expected.type);

    // As a fragment in the other language would be.
    await badge.evaluate(
      (element, lang) => element.parentElement!.setAttribute("lang", lang),
      expected.otherLang,
    );

    await expectType(badge, expected.otherType);
  });
}

test.describe("button touch targets on a touch screen", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });

  const expectAtLeast44 = async (target: Locator, label: string) => {
    const box = await target.boundingBox();
    expect(box, label).not.toBeNull();
    expect(box?.width ?? 0, `${label} width`).toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0, `${label} height`).toBeGreaterThanOrEqual(44);
  };

  for (const [locale, expected] of Object.entries(LOCALES)) {
    test(`every shared Button is at least 44px in /${locale}/chat`, async ({
      page,
    }) => {
      await saveSettings(page, { mode: "demo" });
      await page.goto(`/${locale}/chat`);

      await expectAtLeast44(
        page.getByRole("button", { name: expected.find }),
        "find",
      );
      await expectAtLeast44(
        page.getByRole("button", { name: expected.settings }),
        "settings",
      );

      // Every visible shared Button on the empty screen (header + starter suggestions).
      const initialButtons = page.locator("button[data-slot='button']:visible");
      const initialCount = await initialButtons.count();
      expect(initialCount).toBeGreaterThan(2);
      for (let index = 0; index < initialCount; index += 1) {
        await expectAtLeast44(
          initialButtons.nth(index),
          `initial button ${index}`,
        );
      }

      // Send a message so Message and Answer actions appear too.
      const composer = page.getByRole("textbox", { name: expected.composer });
      await composer.tap();
      await page.keyboard.type("hello");
      await page.getByRole("button", { name: expected.send }).tap();

      await expect(
        page.getByRole("button", { name: expected.regenerate }),
      ).toBeVisible({ timeout: 30_000 });

      await expectAtLeast44(
        page.getByRole("button", { name: expected.edit }),
        "edit",
      );
      await expectAtLeast44(
        page.getByRole("button", { name: expected.copy }).first(),
        "copy",
      );
      await expectAtLeast44(
        page.getByRole("button", { name: expected.regenerate }),
        "regenerate",
      );

      const postButtons = page.locator("button[data-slot='button']:visible");
      const postCount = await postButtons.count();
      for (let index = 0; index < postCount; index += 1) {
        await expectAtLeast44(postButtons.nth(index), `post button ${index}`);
      }
    });
  }
});

test.describe("Model and Effort picker alignment in LTR and RTL", () => {
  const LIVE_SETTINGS = {
    mode: "live",
    provider: "google",
    apiKey: "AIzaSyTestKeyForAlignment1234",
    model: "gemini-3.5-flash-lite",
    effort: "medium",
  };

  for (const [locale, dir, modelName, effortName] of [
    ["en", "ltr", /^Model:/, /^Effort:/],
    ["ar", "rtl", /^النموذج:/, /^الجهد:/],
  ] as const) {
    test(`opens Model and Effort menus to the inline-end side in /${locale}/chat`, async ({
      page,
    }) => {
      await saveSettings(page, LIVE_SETTINGS);
      await page.goto(`/${locale}/chat`);

      for (const triggerPattern of [modelName, effortName]) {
        const trigger = page.getByRole("button", { name: triggerPattern });
        const triggerBox = await trigger.boundingBox();
        await trigger.click();
        const menu = page.getByRole("menu");
        await expect(menu).toBeVisible();
        expect(triggerBox).not.toBeNull();

        // Wait for the menu's open zoom-in animation to settle before measuring edges.
        await expect
          .poll(async () => {
            const menuBox = await menu.boundingBox();
            if (!menuBox) return Number.POSITIVE_INFINITY;
            return dir === "ltr"
              ? Math.abs(menuBox.x - triggerBox!.x)
              : Math.abs(
                  menuBox.x +
                    menuBox.width -
                    (triggerBox!.x + triggerBox!.width),
                );
          })
          .toBeLessThanOrEqual(4);

        await page.keyboard.press("Escape");
        await expect(menu).toBeHidden();
      }
    });
  }
});
