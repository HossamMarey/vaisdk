/**
 * The brand guide's Motion section, in the built app, where the CSS is real:
 * each Motion token moves its sample, and nothing moves for a person who asked
 * for less motion.
 */
import { expect, test, type Page } from "@playwright/test";

const LOCALES = {
  // `way` is which way a sample travels: toward inline-end.
  en: { heading: "Motion", play: "Play", way: 1 },
  ar: { heading: "الحركة", play: "تشغيل", way: -1 },
};

const openMotion = async (page: Page, locale: keyof typeof LOCALES) => {
  await page.goto(`/${locale}/brand`);

  return page.getByRole("region", { name: LOCALES[locale].heading });
};

/** The dot a token moves. */
const getDot = (page: Page, token: string) =>
  page.locator(`[data-motion-sample="${token}"]`);

const getX = async (page: Page, token: string) =>
  (await getDot(page, token).boundingBox())?.x ?? 0;

const MOVING = [
  "duration-micro",
  "duration-enter",
  "duration-hero",
  "duration-loop",
  "easing-standard",
  "easing-enter",
  "easing-exit",
  "spring-snappy",
  "spring-gentle",
  "spring-flight",
];

for (const locale of ["en", "ar"] as const) {
  const { play, way } = LOCALES[locale];

  test(`every Motion token moves its sample toward inline-end in /${locale}`, async ({
    page,
  }) => {
    const section = await openMotion(page, locale);
    await expect(section).toBeVisible();

    const starts = await Promise.all(MOVING.map((token) => getX(page, token)));
    await section.getByRole("button", { name: play }).click();

    for (const [index, token] of MOVING.entries()) {
      await expect
        .poll(async () => ((await getX(page, token)) - starts[index]!) * way, {
          message: `${token} moves`,
        })
        .toBeGreaterThan(50);
    }
    // A sample that has moved stays in its track, so the page gets no wider.
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBe(0);
  });

  test(`the samples take their timing from the Brand theme in /${locale}`, async ({
    page,
  }) => {
    await openMotion(page, locale);
    const track = (token: string) => getDot(page, token).locator("..");

    await expect(track("duration-enter")).toHaveCSS(
      "transition-duration",
      "0.3s",
    );
    await expect(track("duration-loop")).toHaveCSS(
      "transition-duration",
      "1.6s",
    );
    await expect(track("easing-exit")).toHaveCSS(
      "transition-timing-function",
      "cubic-bezier(0.4, 0, 1, 1)",
    );
    await expect(getDot(page, "stagger-2")).toHaveCSS(
      "transition-delay",
      "0.12s",
    );
  });

  test(`asking for less motion mid-move puts every sample at its end in /${locale}`, async ({
    page,
  }) => {
    const section = await openMotion(page, locale);
    const start = await getX(page, "spring-flight");

    await section.getByRole("button", { name: play }).click();
    await page.emulateMedia({ reducedMotion: "reduce" });
    // Two frames to take the change in, far less than the spring needs.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );

    // A CSS transition that is dropped is at its end, so it marks where that is.
    const end = await getX(page, "duration-hero");
    expect((end - start) * way).toBeGreaterThan(50);
    for (const token of ["spring-snappy", "spring-gentle", "spring-flight"]) {
      expect(await getX(page, token), token).toBeCloseTo(end, 0);
    }
  });

  test(`the samples stay still under reduced motion in /${locale}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const section = await openMotion(page, locale);

    await expect(getDot(page, "duration-enter")).toBeVisible();
    await expect(section.getByRole("button", { name: play })).toBeHidden();
    expect(
      await section.evaluate(
        (element) => element.getAnimations({ subtree: true }).length,
      ),
    ).toBe(0);
    await expect(getDot(page, "duration-enter").locator("..")).toHaveCSS(
      "transition-property",
      "none",
    );
  });
}
