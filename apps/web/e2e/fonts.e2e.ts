/**
 * The Brand fonts, in the built app: served by Sahm, in the family of the
 * language, and there by the time the page is drawn.
 */
import { expect, test, type Page } from "@playwright/test";

const LOCALES = [
  { locale: "en", badge: "Demo mode", otherLang: "ar" },
  { locale: "ar", badge: "الوضع التجريبي", otherLang: "en" },
];

// `next/font` names a family `__IBM_Plex_Sans_<hash>`, never the plain name.
const LATIN = /^"?__IBM_Plex_Sans_(?!Arabic)/;
const ARABIC = /^"?__IBM_Plex_Sans_Arabic_/;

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

for (const { locale, badge, otherLang } of LOCALES) {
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
      const target = page.getByText(badge, { exact: true });
      const family = (lang?: string) =>
        target.evaluate((element, nextLang) => {
          if (nextLang) element.parentElement!.setAttribute("lang", nextLang);

          return getComputedStyle(element).fontFamily;
        }, lang);
      const own = locale === "ar" ? ARABIC : LATIN;
      const other = locale === "ar" ? LATIN : ARABIC;

      expect(await family()).toMatch(own);
      // An English fragment in the Arabic interface, and the reverse.
      expect(await family(otherLang)).toMatch(other);
    });

    test("serves the code font by the same route", async ({ page }) => {
      await saveDemoMode(page);
      await page.goto(`/${locale}/chat`);

      const code = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue(
          "--font-code",
        ),
      );
      expect(code).toMatch(/__JetBrains_Mono_/);
    });
  });
}
