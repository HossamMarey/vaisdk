/**
 * The Mascot on the composer, in the built app and in Demo mode. It reads only
 * what the Mascot's box says and where it is, never how it's drawn, so these
 * hold for any renderer.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";

// The Mascot is hidden until its Rive art lands (#112), so these run against the
// server that shows the placeholder.
test.use({ baseURL: `http://localhost:${process.env.MASCOT_SERVER_PORT}` });

const LOCALES = {
  en: {
    composer: "Message",
    typed: "Hello",
    removeQueued: "Remove",
    other: { locale: "ar", switcher: /العربية/, composer: "الرسالة" },
  },
  ar: {
    composer: "الرسالة",
    typed: "مرحبا",
    removeQueued: "إزالة",
    other: { locale: "en", switcher: /English/, composer: "Message" },
  },
} as const;

type Locale = keyof typeof LOCALES;

/** Its Scripted answer searches the web, then streams for a while. */
const SEARCH_PROMPT = "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر";

const TRY_DEMO = /^(Try demo mode|جرّب الوضع التجريبي)$/;
const REGENERATE = /^(Regenerate|إعادة التوليد)$/;

const openChat = async (
  page: Page,
  locale: Locale,
  route: "chat" | "long-conversation" = "chat",
) => {
  await page.goto(`/${locale}/${route}`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: TRY_DEMO }).click();
  const composer = page.getByRole("textbox", {
    name: LOCALES[locale].composer,
  });
  await expect(composer).toHaveAttribute("contenteditable", "true");

  return composer;
};

const getMascot = (page: Page) => page.locator("[data-mascot]");
const getFrame = (page: Page) => page.locator("[data-composer]");

const getBox = async (target: Locator) => (await target.boundingBox())!;

/** Which half of the composer the Mascot is over. */
const getSide = async (page: Page) => {
  const mascot = await getBox(getMascot(page));
  const frame = await getBox(getFrame(page));

  return mascot.x + mascot.width / 2 > frame.x + frame.width / 2
    ? "right"
    : "left";
};

const expectReaction = (page: Page, reaction: string | RegExp) =>
  expect(getMascot(page)).toHaveAttribute("data-mascot-reaction", reaction);

const nextFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );

/** What the browser says when its tab is put away, or brought back. */
const setTabHidden = (page: Page, isHidden: boolean) =>
  page.evaluate((isAway) => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => isAway,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, isHidden);

/** Where the Mascot is, across the screen, frame after frame. */
const watchItsPlace = (page: Page) =>
  page.evaluate(() => {
    const seen: number[] = [];
    const read = () => {
      const box = document.querySelector("[data-mascot]");
      seen.push(box?.getBoundingClientRect().x ?? 0);
      if (seen.length < 120) {
        requestAnimationFrame(read);
      }
    };
    requestAnimationFrame(read);
    Object.assign(window, { mascotPlaces: seen });
  });

const readPlaces = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { mascotPlaces: number[] }).mascotPlaces,
  );

/**
 * How many pixels of two pictures differ to the eye. Drawing the same thing
 * again can shade an edge by a level or two, which this passes over.
 */
const countChangedPixels = (page: Page, before: Buffer, after: Buffer) =>
  page.evaluate(
    async (pictures) => {
      const [first, second] = await Promise.all(
        pictures.map(async (picture) => {
          const bytes = Uint8Array.from(atob(picture), (c) => c.charCodeAt(0));
          const bitmap = await createImageBitmap(new Blob([bytes]));
          const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
          const context = canvas.getContext("2d")!;
          context.drawImage(bitmap, 0, 0);
          return context.getImageData(0, 0, bitmap.width, bitmap.height);
        }),
      );
      if (first!.data.length !== second!.data.length) {
        return Number.POSITIVE_INFINITY;
      }
      let changed = 0;
      for (let at = 0; at < first!.data.length; at += 4) {
        const isChanged = [0, 1, 2].some(
          (channel) =>
            Math.abs(first!.data[at + channel]! - second!.data[at + channel]!) >
            16,
        );
        changed += isChanged ? 1 : 0;
      }
      return changed;
    },
    [before.toString("base64"), after.toString("base64")],
  );

for (const locale of ["en", "ar"] as const) {
  const copy = LOCALES[locale];
  const side = locale === "en" ? "right" : "left";
  const otherSide = locale === "en" ? "left" : "right";

  test.describe(`the Mascot in /${locale}/chat`, () => {
    test("stands on the composer's top edge at inline-end", async ({
      page,
    }) => {
      await openChat(page, locale, "long-conversation");
      const mascot = getMascot(page);

      await expect(mascot).toBeVisible();
      await expect(mascot).toHaveAttribute("aria-hidden", "true");
      const box = await getBox(mascot);
      expect(box.width).toBe(56);
      expect(box.height).toBe(56);
      // Its feet are on the frame's top border.
      const frame = await getBox(getFrame(page));
      expect(Math.abs(box.y + box.height - frame.y)).toBeLessThanOrEqual(2);
      expect(await getSide(page)).toBe(side);
    });

    test("breathes and blinks while nothing is happening", async ({ page }) => {
      const composer = await openChat(page, locale);
      await composer.blur();
      await expectReaction(page, "idle");
      const first = await getMascot(page).screenshot({ animations: "allow" });

      await expect
        .poll(async () =>
          countChangedPixels(
            page,
            first,
            await getMascot(page).screenshot({ animations: "allow" }),
          ),
        )
        .toBeGreaterThan(0);
    });

    test("pauses its loops while the tab is hidden", async ({ page }) => {
      const composer = await openChat(page, locale);
      await composer.blur();
      await expectReaction(page, "idle");
      const countRunning = () =>
        getMascot(page).evaluate(
          (element) =>
            element
              .getAnimations({ subtree: true })
              .filter((animation) => animation.playState === "running").length,
        );
      await expect.poll(countRunning).toBeGreaterThan(0);

      await setTabHidden(page, true);
      await expect.poll(countRunning).toBe(0);
      // And none starts over while it stays hidden.
      await page.waitForTimeout(500);
      expect(await countRunning()).toBe(0);

      await setTabHidden(page, false);
      await expect.poll(countRunning).toBeGreaterThan(0);
    });

    test("changes state on focus, typing, send and the Answer", async ({
      page,
    }) => {
      const composer = await openChat(page, locale);
      await composer.blur();
      await expectReaction(page, "idle");

      await composer.focus();
      await expectReaction(page, "awake");

      await composer.pressSequentially("Hello", { delay: 50 });
      await expectReaction(page, "typing");
      // A second without typing, with a draft, and it thinks.
      await expectReaction(page, "thoughtful");

      await composer.fill(SEARCH_PROMPT);
      await composer.press("Enter");
      await expect(getMascot(page)).toHaveAttribute(
        "data-mascot-trigger",
        "send",
      );
      await expectReaction(page, "searching");
      await expectReaction(page, "streaming");
    });

    test("flies to the composer's other end on a locale switch", async ({
      page,
    }) => {
      await openChat(page, locale, "long-conversation");
      const before = await getBox(getMascot(page));

      await watchItsPlace(page);
      await page.getByRole("button", { name: copy.other.switcher }).click();
      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        copy.other.locale,
      );
      await expect(getMascot(page)).toHaveAttribute(
        "data-mascot-trigger",
        "flip",
      );
      await expect.poll(() => getSide(page)).toBe(otherSide);

      // It went across through the places between, not in one jump.
      await expect.poll(async () => (await readPlaces(page)).length).toBe(120);
      const after = await getBox(getMascot(page));
      const [low, high] = [before.x, after.x].sort((a, b) => a - b);
      const between = (await readPlaces(page)).filter(
        (x) => x > low! + 50 && x < high! - 50,
      );
      expect(between.length).toBeGreaterThan(2);
    });

    test("leaves the Queued messages' buttons clear", async ({ page }) => {
      const composer = await openChat(page, locale);
      await composer.fill(SEARCH_PROMPT);
      await composer.press("Enter");
      await composer.fill("Then this");
      await composer.press("Enter");

      // Wait for the hero-to-composer flight to land on the composer's top edge.
      await expect
        .poll(async () => {
          const box = await getBox(getMascot(page));
          const frame = await getBox(getFrame(page));
          return (
            Math.round(box.height) === 56 &&
            Math.abs(box.y + box.height - frame.y) <= 2
          );
        })
        .toBe(true);

      const remove = await getBox(
        page.getByRole("button", { name: copy.removeQueued }),
      );
      const mascot = await getBox(getMascot(page));

      expect(remove.y + remove.height).toBeLessThanOrEqual(mascot.y);
    });

    test("holds a still pose under reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const composer = await openChat(page, locale, "long-conversation");
      const mascot = getMascot(page);
      await composer.focus();
      await expectReaction(page, "still");
      // The locale's own script, so the composer keeps its height and its edge
      // stays where it is under the pictures.
      const readPicture = () => mascot.screenshot({ animations: "allow" });
      const still = await readPicture();
      const expectStillPicture = async () =>
        expect(await countChangedPixels(page, still, await readPicture())).toBe(
          0,
        );

      await composer.pressSequentially(copy.typed, { delay: 50 });
      await expectStillPicture();

      await composer.fill(SEARCH_PROMPT);
      await composer.press("Enter");
      await expect(page.getByRole("button", { name: REGENERATE })).toBeVisible({
        timeout: 45_000,
      });
      await composer.focus();
      await expectReaction(page, "still");
      await expectStillPicture();
      expect(
        await mascot.evaluate(
          (element) => element.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0);

      // A locale switch puts it at the other end at once.
      await page.getByRole("button", { name: copy.other.switcher }).click();
      await nextFrames(page);
      const placed = await getBox(mascot);
      expect(await getSide(page)).toBe(otherSide);
      await page.waitForTimeout(500);
      expect(await getBox(mascot)).toEqual(placed);
    });
  });

  test.describe(`the Mascot on a phone in /${locale}/chat`, () => {
    test.use({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });

    test("is hidden while the composer is one line, and back when it opens", async ({
      page,
    }) => {
      const composer = await openChat(page, locale, "long-conversation");
      await composer.blur();
      const mascot = getMascot(page);

      await expect(mascot).toBeHidden();

      await composer.tap();
      await expect(mascot).toBeVisible();
      expect(await getSide(page)).toBe(side);

      await composer.blur();
      await expect(mascot).toBeHidden();

      // A draft keeps the composer open, and the Mascot with it.
      await composer.tap();
      await page.keyboard.type("Draft");
      await composer.blur();
      await expect(mascot).toBeVisible();
    });
  });
}
