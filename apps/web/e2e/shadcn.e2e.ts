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
    type: LATIN,
    otherLang: "ar",
    otherType: ARABIC,
  },
  ar: {
    badge: "الوضع التجريبي",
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
