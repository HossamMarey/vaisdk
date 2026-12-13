/**
 * Hero empty Conversation with the Mascot (#109):
 * - First frame is complete without JS (greeting, large centred Mascot, and
 *   all six Starter suggestions render in the server HTML).
 * - In /en/chat and /ar/chat, the Mascot stands large in the centre above the
 *   greeting, Starter suggestions stagger from inline-start, and picking a
 *   suggestion or sending a Message flies the Mascot down to perch on the
 *   composer's inline-end top edge.
 * - Under `prefers-reduced-motion: reduce`, everything appears in its final
 *   state at once with zero animation, and sending perches the Mascot at once.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    greeting: "What would you like to explore today?",
    settings: "AI settings",
    suggestions: "Starter suggestions",
    composer: "Message",
    side: "right" as const,
    inlineStartSign: "-1",
    question: "Explain the quadratic formula",
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    greeting: "ما الذي تودّ استكشافه اليوم؟",
    settings: "إعدادات الذكاء الاصطناعي",
    suggestions: "اقتراحات للبدء",
    composer: "الرسالة",
    side: "left" as const,
    inlineStartSign: "1",
    question: "اعكس هذا النص",
  },
} as const;

type Locale = keyof typeof LOCALES;

const openChat = async (page: Page, locale: Locale) => {
  const copy = LOCALES[locale];
  await page.goto(`/${locale}/chat`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: copy.tryDemo }).click();
  const composer = page.getByRole("textbox", { name: copy.composer });
  await expect(composer).toHaveAttribute("contenteditable", "true");

  return composer;
};

const getMascot = (page: Page) => page.locator("[data-mascot]");
const getFrame = (page: Page) => page.locator("[data-composer]");
const getBox = async (target: Locator) => (await target.boundingBox())!;

const getSide = async (page: Page) => {
  const mascot = await getBox(getMascot(page));
  const frame = await getBox(getFrame(page));

  return mascot.x + mascot.width / 2 > frame.x + frame.width / 2
    ? "right"
    : "left";
};

/** Watches the Mascot's vertical centre and arrow shot across animation frames during flight. */
const watchFlight = (page: Page) =>
  page.evaluate(() => {
    const sample = { ys: [] as number[], hasShotArrow: false };
    const read = () => {
      const box = document.querySelector("[data-mascot]");
      if (box) {
        const rect = box.getBoundingClientRect();
        sample.ys.push(rect.y + rect.height / 2);
        const arrow = box.querySelector("[data-mascot-arrow]");
        if (arrow) {
          const style = getComputedStyle(arrow);
          if (style.transform !== "none" || Number(style.opacity) < 0.99) {
            sample.hasShotArrow = true;
          }
        }
      }
      if (sample.ys.length < 90) {
        requestAnimationFrame(read);
      }
    };
    requestAnimationFrame(read);
    Object.assign(window, { __heroFlightSample: sample });
  });

const readFlightSample = (page: Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          __heroFlightSample: { ys: number[]; hasShotArrow: boolean };
        }
      ).__heroFlightSample,
  );

const expectPerched = async (page: Page, expectedSide: "left" | "right") => {
  const mascot = getMascot(page);
  await expect(mascot).toHaveAttribute("data-mascot-placement", "perched");

  await expect
    .poll(async () => {
      const box = await getBox(mascot);
      const frame = await getBox(getFrame(page));

      return {
        width: Math.round(box.width),
        height: Math.round(box.height),
        isLanded: Math.abs(box.y + box.height - frame.y) <= 2,
        side:
          box.x + box.width / 2 > frame.x + frame.width / 2 ? "right" : "left",
      };
    })
    .toMatchObject({
      width: 56,
      height: 56,
      isLanded: true,
      side: expectedSide,
    });
};

for (const locale of ["en", "ar"] as const) {
  const copy = LOCALES[locale];

  // As people get it while the Mascot has no art (#112).
  test.describe(`hero with no Mascot in /${locale}/chat`, () => {
    const getMarks = (page: Page) =>
      page.locator(
        "[data-mascot], [data-mascot-drawing], [data-hero-mascot-slot]",
      );
    const readHero = (page: Page) =>
      page.locator("[data-empty-hero]").evaluate((hero) => ({
        running: hero.getAnimations({ subtree: true }).length,
        // Nothing is reserved above the greeting.
        aboveGreeting: hero.querySelector("[data-hero-greeting]")!
          .previousElementSibling,
        suggestions: Array.from(
          hero.querySelectorAll("[data-hero-suggestion]"),
        ).map((item) => {
          const style = getComputedStyle(item);

          return {
            delay: style.animationDelay,
            opacity: style.opacity,
            transform: style.transform,
          };
        }),
      }));
    const atRest = { delay: "0s", opacity: "1", transform: "none" };

    test("is complete on the first frame without JavaScript", async ({
      browser,
    }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();

      try {
        await page.goto(`/${locale}/chat`, { waitUntil: "domcontentloaded" });

        await expect(
          page.getByRole("heading", { name: copy.greeting }),
        ).toBeVisible();
        await expect(getMarks(page)).toHaveCount(0);
        const hero = await readHero(page);
        expect(hero.running).toBe(0);
        expect(hero.aboveGreeting).toBeNull();
        expect(hero.suggestions).toEqual(Array(6).fill(atRest));
      } finally {
        await context.close();
      }
    });

    test("staggers the suggestions, with no Mascot there, on the composer or in settings", async ({
      page,
    }) => {
      await openChat(page, locale);

      await expect(
        page.getByRole("heading", { name: copy.greeting }),
      ).toBeVisible();
      await expect(getMarks(page)).toHaveCount(0);
      const hero = await readHero(page);
      expect(hero.aboveGreeting).toBeNull();
      expect(hero.suggestions.map((item) => item.delay)).toEqual([
        "0s",
        "0.06s",
        "0.12s",
        "0.18s",
        "0.24s",
        "0.3s",
      ]);

      await page
        .getByRole("button", { name: copy.settings, exact: true })
        .click();
      const dialog = page.getByRole("dialog", { name: copy.settings });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("switch")).toHaveCount(0);
      await page.keyboard.press("Escape");

      await page
        .getByRole("region", { name: copy.suggestions })
        .getByRole("button")
        .first()
        .click();
      await expect(page.locator("[data-empty-hero]")).toHaveCount(0);
      await expect(page.locator("[data-message-id]").first()).toBeVisible();
      await expect(getMarks(page)).toHaveCount(0);
    });

    test("shows everything at rest under reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await openChat(page, locale);

      const hero = await readHero(page);
      expect(hero.running).toBe(0);
      expect(
        hero.suggestions.map(({ opacity, transform }) => ({
          opacity,
          transform,
        })),
      ).toEqual(Array(6).fill({ opacity: "1", transform: "none" }));
      await expect(getMarks(page)).toHaveCount(0);
    });
  });

  test.describe(`hero empty Conversation in /${locale}/chat`, () => {
    // Against the server that shows the placeholder.
    test.use({
      baseURL: `http://localhost:${process.env.MASCOT_SERVER_PORT}`,
    });

    test("renders the complete hero on first frame without JavaScript", async ({
      browser,
    }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();

      try {
        await page.goto(`/${locale}/chat`, { waitUntil: "domcontentloaded" });

        // Inspect immediately on the first frame without waiting for any animation.
        const firstFrame = await page.evaluate(() => {
          const hero = document.querySelector("[data-empty-hero]");
          const mascotSlot = hero?.querySelector("[data-hero-mascot-enter]");
          const mascot = hero?.querySelector("[data-mascot]");
          const greeting = hero?.querySelector("[data-hero-greeting]");
          const heading = greeting?.querySelector("h2");
          const suggestions = Array.from(
            hero?.querySelectorAll("[data-hero-suggestion]") ?? [],
          );
          const readVisual = (el: Element | null | undefined) => {
            if (!el) return null;
            const style = getComputedStyle(el);
            return {
              opacity: style.opacity,
              transform: style.transform,
              animationName: style.animationName,
            };
          };
          const rect = mascot?.getBoundingClientRect();

          return {
            hasJsAttr: document.documentElement.hasAttribute("data-js"),
            runningAnimations: hero
              ? hero.getAnimations({ subtree: true }).length
              : -1,
            placement: mascot?.getAttribute("data-mascot-placement") ?? null,
            mascotWidth: rect ? Math.round(rect.width) : 0,
            mascotHeight: rect ? Math.round(rect.height) : 0,
            headingText: heading?.textContent ?? null,
            mascotSlot: readVisual(mascotSlot),
            greeting: readVisual(greeting),
            suggestions: suggestions.map(readVisual),
          };
        });

        expect(firstFrame.hasJsAttr).toBe(false);
        expect(firstFrame.runningAnimations).toBe(0);
        expect(firstFrame.placement).toBe("hero");
        expect(firstFrame.mascotWidth).toBe(112);
        expect(firstFrame.mascotHeight).toBe(112);
        expect(firstFrame.headingText).toBe(copy.greeting);
        expect(firstFrame.mascotSlot).toEqual({
          opacity: "1",
          transform: "none",
          animationName: "none",
        });
        expect(firstFrame.greeting).toEqual({
          opacity: "1",
          transform: "none",
          animationName: "none",
        });
        expect(firstFrame.suggestions).toHaveLength(6);
        for (const item of firstFrame.suggestions) {
          expect(item).toEqual({
            opacity: "1",
            transform: "none",
            animationName: "none",
          });
        }
      } finally {
        await context.close();
      }
    });

    test("shows the large centred Mascot, greeting and staggered suggestions, then flies on picking a suggestion", async ({
      page,
    }) => {
      await openChat(page, locale);

      const hero = page.locator("[data-empty-hero]");
      const mascot = getMascot(page);
      const heading = page.getByRole("heading", { name: copy.greeting });
      await expect(hero).toBeVisible();
      await expect(mascot).toBeVisible();
      await expect(mascot).toHaveAttribute("data-mascot-placement", "hero");
      await expect(heading).toBeVisible();

      // Mascot is large (112px), centred horizontally, and sits above the greeting.
      const heroBox = await getBox(hero);
      const mascotBox = await getBox(mascot);
      const headingBox = await getBox(heading);
      expect(Math.round(mascotBox.width)).toBe(112);
      expect(Math.round(mascotBox.height)).toBe(112);
      const mascotCenter = mascotBox.x + mascotBox.width / 2;
      const heroCenter = heroBox.x + heroBox.width / 2;
      expect(Math.abs(mascotCenter - heroCenter)).toBeLessThanOrEqual(4);
      expect(mascotBox.y + mascotBox.height).toBeLessThanOrEqual(
        headingBox.y + 2,
      );

      // The Mascot settles on the gentle spring, as CSS takes it.
      const settle = await page
        .locator("[data-hero-mascot-slot]")
        .evaluate((element) => {
          const style = getComputedStyle(element);
          const root = getComputedStyle(document.documentElement);

          /** Both `584ms` and `.584s`, as the built CSS may write it. */
          const toMs = (time: string) =>
            Number.parseFloat(time) * (time.trim().endsWith("ms") ? 1 : 1000);

          return {
            name: style.animationName,
            easing: style.animationTimingFunction,
            duration: toMs(style.animationDuration),
            spring: toMs(
              root.getPropertyValue("--transition-duration-spring-gentle"),
            ),
          };
        });
      expect(settle.name).toBe("sahm-hero-mascot-enter");
      expect(settle.easing).toMatch(/^linear\(/);
      expect(settle.duration).toBe(settle.spring);

      // Starter suggestions stagger from inline-start using Motion tokens.
      const items = page.locator("[data-hero-suggestion]");
      await expect(items).toHaveCount(6);
      const staggerMeta = await items.evaluateAll((elements) =>
        elements.map((el) => {
          const style = getComputedStyle(el);
          return {
            delay: style.animationDelay,
            sign: style.getPropertyValue("--inline-start-sign").trim(),
          };
        }),
      );
      expect(staggerMeta.map((entry) => entry.delay)).toEqual([
        "0s",
        "0.06s",
        "0.12s",
        "0.18s",
        "0.24s",
        "0.3s",
      ]);
      for (const entry of staggerMeta) {
        expect(entry.sign).toBe(copy.inlineStartSign);
      }

      // Picking a suggestion removes the hero and flies the Mascot to the composer.
      const heroCenterY = mascotBox.y + mascotBox.height / 2;
      await watchFlight(page);
      await page
        .getByRole("region", { name: copy.suggestions })
        .getByRole("button")
        .first()
        .click();

      await expect(hero).toHaveCount(0);
      await expectPerched(page, copy.side);

      // Confirm the Mascot travelled through intermediate vertical positions and shot its arrow.
      await expect
        .poll(async () => (await readFlightSample(page)).ys.length)
        .toBe(90);
      const flight = await readFlightSample(page);
      const perchedBox = await getBox(mascot);
      const perchedCenterY = perchedBox.y + perchedBox.height / 2;
      const between = flight.ys.filter(
        (y) => y > heroCenterY + 20 && y < perchedCenterY - 20,
      );
      expect(between.length).toBeGreaterThan(2);
      expect(flight.hasShotArrow).toBe(true);
    });

    test("moves the Mascot from the hero to the composer when sending from the composer", async ({
      page,
    }) => {
      const composer = await openChat(page, locale);
      await expect(getMascot(page)).toHaveAttribute(
        "data-mascot-placement",
        "hero",
      );

      await composer.fill(copy.question);
      await watchFlight(page);
      const drawing = await page
        .locator("[data-mascot-drawing]")
        .elementHandle();
      await composer.press("Enter");

      await expect(page.locator("[data-empty-hero]")).toHaveCount(0);
      await expectPerched(page, copy.side);
      // The same drawing moved, so a renderer sees the change of `isHero`.
      expect(
        await page.evaluate(
          (before) =>
            before === document.querySelector("[data-mascot-drawing]"),
          drawing,
        ),
      ).toBe(true);
      await expect
        .poll(async () => (await readFlightSample(page)).hasShotArrow)
        .toBe(true);
    });

    test("renders final state at once under reduced motion and perches without flight", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const composer = await openChat(page, locale);

      const hero = page.locator("[data-empty-hero]");
      const mascot = getMascot(page);
      await expect(hero).toBeVisible();
      await expect(mascot).toHaveAttribute("data-mascot-placement", "hero");
      await expect(mascot).toHaveAttribute("data-mascot-reaction", "still");

      // Zero CSS animations on hero mascot, greeting, and suggestions.
      const heroAnimations = await hero.evaluate((element) => ({
        runningCount: element.getAnimations({ subtree: true }).length,
        greetingOpacity: getComputedStyle(
          element.querySelector("[data-hero-greeting]")!,
        ).opacity,
        suggestionStates: Array.from(
          element.querySelectorAll("[data-hero-suggestion]"),
        ).map((item) => {
          const style = getComputedStyle(item);
          return {
            animationName: style.animationName,
            opacity: style.opacity,
            transform: style.transform,
          };
        }),
      }));
      expect(heroAnimations.runningCount).toBe(0);
      expect(heroAnimations.greetingOpacity).toBe("1");
      expect(heroAnimations.suggestionStates).toHaveLength(6);
      for (const state of heroAnimations.suggestionStates) {
        expect(state).toEqual({
          animationName: "none",
          opacity: "1",
          transform: "none",
        });
      }

      // Sending places the Mascot on the composer immediately with no flight animation.
      await composer.fill(copy.question);
      await composer.press("Enter");

      await expect(hero).toHaveCount(0);
      await expect(mascot).toHaveAttribute("data-mascot-placement", "perched");
      await expect(mascot).toHaveAttribute("data-mascot-reaction", "still");
      expect(await getSide(page)).toBe(copy.side);
      const box = await getBox(mascot);
      expect(Math.round(box.width)).toBe(56);
      expect(Math.round(box.height)).toBe(56);
      expect(
        await mascot.evaluate(
          (element) => element.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0);
    });

    test("keeps the hero working when the Mascot is turned off in AI settings", async ({
      page,
    }) => {
      await page.addInitScript(() => {
        window.localStorage.setItem(
          "sahm.ai-settings.v1",
          JSON.stringify({
            state: { settings: { mode: "demo" }, mascotEnabled: false },
            version: 0,
          }),
        );
      });
      await page.goto(`/${locale}/chat`, { waitUntil: "domcontentloaded" });

      const hero = page.locator("[data-empty-hero]");
      await expect(hero).toBeVisible();
      await expect(
        page.getByRole("heading", { name: copy.greeting }),
      ).toBeVisible();
      await expect(getMascot(page)).toHaveCount(0);
      await expect(page.locator("[data-hero-mascot-slot]")).toHaveCount(0);

      const suggestions = page
        .getByRole("region", { name: copy.suggestions })
        .getByRole("button");
      await expect(suggestions).toHaveCount(6);

      // Picking a suggestion still starts the Conversation with no Mascot.
      await suggestions.first().click();
      await expect(hero).toHaveCount(0);
      await expect(getMascot(page)).toHaveCount(0);
    });
  });
}
