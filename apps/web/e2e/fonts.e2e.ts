/**
 * The Brand fonts, in the built app: served by Sahm, in the family of the
 * language, and there by the time the page is drawn.
 */
import { expect, test, type Page } from "@playwright/test";

const LOCALES = [
  { locale: "en", badge: "Demo mode" },
  { locale: "ar", badge: "الوضع التجريبي" },
];

// `next/font` follows the family with a fallback fitted to its size, so a font
// that arrives late doesn't move the text. Only the variable it sets brings it.
// WebKit writes the names without quotes.
const LATIN = /^"?IBM Plex Sans"?, "?IBM Plex Sans Fallback"?/;
const ARABIC = /^"?IBM Plex Sans Arabic"?, "?IBM Plex Sans Arabic Fallback"?/;
const MONO = /^"?JetBrains Mono"?, "?JetBrains Mono Fallback"?/;

const saveDemoMode = (page: Page) =>
  page.addInitScript(
    (saved) => window.localStorage.setItem("sahm.ai-settings.v1", saved),
    JSON.stringify({ state: { settings: { mode: "demo" } }, version: 0 }),
  );

const watchRequests = (page: Page) => {
  const urls: string[] = [];
  page.on("request", (request) => urls.push(request.url()));

  return urls;
};

for (const { locale, badge } of LOCALES) {
  test.describe(`/${locale}/chat`, () => {
    test("loads no font from outside Sahm, and has them before it shows", async ({
      page,
      baseURL,
    }) => {
      const urls = watchRequests(page);
      await saveDemoMode(page);
      await page.goto(`/${locale}/chat`);
      await page.evaluate(() => document.fonts.ready);

      expect(
        urls.filter((url) => /fonts\.g(oogleapis|static)\.com/.test(url)),
      ).toEqual([]);
      const fonts = urls.filter((url) => /\.woff2?($|\?)/.test(url));
      expect(fonts.length).toBeGreaterThan(0);
      for (const font of fonts) {
        expect(font.startsWith(`${baseURL}/_next/static/media/`)).toBe(true);
      }

      const loaded = await page.evaluate(
        () =>
          [...document.fonts].filter((face) => face.status === "loaded").length,
      );
      expect(loaded).toBeGreaterThan(0);
    });

    test("draws the interface in the family of its own language", async ({
      page,
    }) => {
      await saveDemoMode(page);
      await page.goto(`/${locale}/chat`);
      const own = locale === "ar" ? ARABIC : LATIN;
      const family = (selector: string) =>
        page
          .locator(selector)
          .first()
          .evaluate((element) => getComputedStyle(element).fontFamily);

      expect(
        await page
          .getByText(badge, { exact: true })
          .evaluate((element) => getComputedStyle(element).fontFamily),
      ).toMatch(own);
      expect(await family("body")).toMatch(own);
      expect(
        await page.evaluate(() =>
          getComputedStyle(document.documentElement).getPropertyValue(
            "--font-sans",
          ),
        ),
      ).toMatch(own);
    });

    test("serves the code font by the same route", async ({ page }) => {
      await saveDemoMode(page);
      await page.goto(`/${locale}/chat`);

      const code = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue(
          "--font-code",
        ),
      );
      expect(code.trim()).toMatch(MONO);
    });
  });
}
