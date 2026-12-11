/** Counting visits with Vercel Web Analytics, in the built app. */
import { expect, test, type Page } from "@playwright/test";

const SCRIPT_PATH = "/_vercel/insights/script.js";

/**
 * In place of the script only Vercel serves. Like it, takes the calls the page
 * queued before it loaded, and every one after.
 */
const STAND_IN_SCRIPT = `
  window.va = (...call) => window.reportCall(call);
  (window.vaq ?? []).forEach((call) => window.va(...call));
`;

/** WebKit says this of the layout's viewport setting, analytics or not. */
const KNOWN_ERROR = /Viewport argument key "interactive-widget" not recognized/;

const pageView = (path: string, route: string) => ["pageview", { route, path }];

const watchPolicy = async (page: Page) => {
  const violations: string[] = [];
  await page.exposeFunction("reportViolation", (violation: string) =>
    violations.push(violation),
  );
  await page.addInitScript(() =>
    document.addEventListener("securitypolicyviolation", (event) =>
      (
        window as unknown as { reportViolation: (text: string) => void }
      ).reportViolation(`${event.violatedDirective} ${event.blockedURI}`),
    ),
  );

  return violations;
};

test.describe("on Vercel", () => {
  test.use({ baseURL: `http://localhost:${process.env.VERCEL_SERVER_PORT}` });

  for (const [locale, otherLocale] of [
    ["en", "ar"],
    ["ar", "en"],
  ]) {
    test(`counts each page opened, and nothing else, from /${locale}/brand`, async ({
      page,
    }) => {
      const violations = await watchPolicy(page);
      const calls: unknown[] = [];
      await page.exposeFunction("reportCall", (call: unknown) =>
        calls.push(call),
      );
      await page.route(`**${SCRIPT_PATH}`, (route) =>
        route.fulfill({
          contentType: "text/javascript",
          body: STAND_IN_SCRIPT,
        }),
      );
      const views = [pageView(`/${locale}/brand`, "/[locale]/brand")];

      await page.goto(`/${locale}/brand`);

      await expect.poll(() => calls).toEqual(views);

      // To the other language, without loading a new document.
      await page.locator(`a[href="/${otherLocale}/brand"]`).click();
      views.push(pageView(`/${otherLocale}/brand`, "/[locale]/brand"));

      await expect.poll(() => calls).toEqual(views);

      // The home page goes straight on to the chat, and both are counted.
      await page.locator(`a[href="/${otherLocale}"]`).click();
      await expect(page).toHaveURL(`/${otherLocale}/chat`);
      views.push(
        pageView(`/${otherLocale}`, "/[locale]"),
        pageView(`/${otherLocale}/chat`, "/[locale]/chat"),
      );

      await expect.poll(() => calls).toEqual(views);
      expect(violations).toEqual([]);
    });
  }
});

for (const path of ["/en/chat", "/ar/brand"]) {
  test(`counts nothing off Vercel, and logs no error, in ${path}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" && !KNOWN_ERROR.test(message.text())) {
        errors.push(message.text());
      }
    });
    page.on("pageerror", (error) => errors.push(error.message));
    const requests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/_vercel/")) {
        requests.push(request.url());
      }
    });

    await page.goto(path);
    // The script would be asked for as soon as the page came to life.
    await page.waitForLoadState("networkidle");

    expect(requests).toEqual([]);
    expect(errors).toEqual([]);
  });
}
