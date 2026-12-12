/**
 * Phase 5 in the built app: the same Conversation in Arabic and in English,
 * the language switch while an Answer streams, and the direction of what is
 * read and written. The screenshots go to `apps/web/e2e-screenshots/`, one set
 * per browser.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";

import { expect, test, type Locator, type Page } from "@playwright/test";

// A Conversation of three Scripted answers takes a while to replay.
test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1280, height: 600 } });

const SCREENSHOTS = path.join(import.meta.dirname, "..", "e2e-screenshots");

/** Both Arabic Scripted answers mix Arabic with English names, code and numbers. */
const REACT_19 = "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر";
const REVERSE_TEXT = "اكتب دالة TypeScript لعكس نص عربي وإنجليزي مختلط واشرحها";
/** Its Scripted answer is English, with a table and a formula. */
const ENGLISH_ANSWER =
  "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step";
/** Its Scripted answer is English and long, so there is time to switch while it streams. */
const LONG_ENGLISH = "How do React components work?";

/** An Arabic paragraph that opens with an English term, in more than ten words. */
const ARABIC_AFTER_ENGLISH =
  "React هو مكتبة لبناء واجهات المستخدم التفاعلية وتقسيمها إلى مكونات صغيرة قابلة لإعادة الاستخدام";

const TRY_DEMO = /^(Try demo mode|جرّب الوضع التجريبي)$/;
const SEND = /^(Send|إرسال)$/;
const REGENERATE = /^(Regenerate|إعادة التوليد)$/;
const ANSWER = /^(Answer|الإجابة)$/;
const USER_MESSAGE = /^(You|أنت)$/;
const SWITCH_TO = { ar: /العربية/, en: /English/ } as const;
const BLOCK = "[data-markdown-block]";

type Locale = keyof typeof SWITCH_TO;

const getDir = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

const openChat = async (page: Page, locale: Locale) => {
  await page.goto(`/${locale}/chat`);
  await page.getByRole("button", { name: TRY_DEMO }).click();
};

const getComposer = (page: Page) => page.getByRole("textbox");

/** The button that switches to `locale`. */
const getSwitcher = (page: Page, locale: Locale) =>
  page.getByRole("button", { name: SWITCH_TO[locale] });

const getAnswers = (page: Page) => page.getByRole("article", { name: ANSWER });

const ask = async (page: Page, text: string) => {
  const count = await getAnswers(page).count();
  const composer = getComposer(page);

  await composer.fill(text);
  // The button works on a touch screen too, where Enter adds a line.
  await page.getByRole("button", { name: SEND }).click();
  await expect(getAnswers(page)).toHaveCount(count + 1);
};

const waitForTheEnd = (page: Page) =>
  expect(page.getByRole("button", { name: REGENERATE })).toBeVisible({
    timeout: 45_000,
  });

const askAndWait = async (page: Page, text: string) => {
  await ask(page, text);
  await waitForTheEnd(page);
};

const expectLocale = async (page: Page, locale: Locale) => {
  await expect(page).toHaveURL(new RegExp(`/${locale}/chat`));
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page.locator("html")).toHaveAttribute("dir", getDir(locale));
};

const switchTo = async (page: Page, locale: Locale) => {
  await getSwitcher(page, locale).click();
  await expectLocale(page, locale);
};

const getBox = async (target: Locator) => (await target.boundingBox())!;

const hasNoSideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth <=
      document.documentElement.clientWidth,
  );

/** The Block of an Answer that has `text` in it. */
const getBlock = (answer: Locator, text: string | RegExp) =>
  answer.locator(BLOCK).filter({ hasText: text }).first();

const expectDir = async (block: Locator, dir: "ltr" | "rtl") => {
  await expect(block).toHaveAttribute("dir", dir);
  await expect(block).toHaveAttribute("lang", dir === "rtl" ? "ar" : "en");
  await expect(block).toHaveCSS("direction", dir);
};

test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

test.describe("the same Conversation in both languages", () => {
  test("is drawn in /en and /ar, mirrored, with the Answers in order", async ({
    page,
  }, testInfo) => {
    mkdirSync(SCREENSHOTS, { recursive: true });
    const browser = testInfo.project.name;
    await openChat(page, "en");
    await askAndWait(page, REACT_19);
    await askAndWait(page, REVERSE_TEXT);
    await askAndWait(page, ENGLISH_ANSWER);
    const answers = getAnswers(page);
    await expect(answers).toHaveCount(3);
    const composerEnglish = await getBox(getComposer(page));
    const fonts: Record<Locale, string[]> = { en: [], ar: [] };

    for (const locale of ["en", "ar"] as const) {
      if (locale === "ar") {
        await switchTo(page, "ar");
      }
      // The same Answers, still in the same order, whatever the language.
      await expect(answers).toHaveCount(3);
      await expect(answers.nth(0)).toContainText("React 19");
      await expect(answers.nth(1)).toContainText("reverseText");
      await expect(answers.nth(2)).toContainText("So the solutions are");
      expect(await hasNoSideways(page)).toBe(true);

      // Nothing draws outside the window, and the page's own box mirrors.
      for (const answer of [answers.nth(0), answers.nth(1), answers.nth(2)]) {
        await answer.scrollIntoViewIfNeeded();
        const box = await getBox(answer);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(1280);
      }
      await expect(page.locator("main").first()).toHaveCSS(
        "direction",
        getDir(locale),
      );

      // Each Answer's first Block, in the direction of its own words.
      const arabicBlock = answers.nth(0).locator(BLOCK).first();
      const mixedBlock = getBlock(answers.nth(1), "Intl.Segmenter");
      const englishBlock = getBlock(answers.nth(2), "So the solutions are");
      await expectDir(arabicBlock, "rtl");
      await expectDir(mixedBlock, "rtl");
      await expectDir(englishBlock, "ltr");
      // Its type follows its own words too, not the language of the page.
      fonts[locale] = await Promise.all(
        [arabicBlock, mixedBlock, englishBlock].map((block) =>
          block.evaluate((node) => getComputedStyle(node).fontFamily),
        ),
      );
      // Code stays left to right, in either UI direction.
      await expect(answers.nth(1).locator("pre").first()).toHaveCSS(
        "direction",
        "ltr",
      );

      await page.getByRole("article").first().scrollIntoViewIfNeeded();
      await page.screenshot({
        path: path.join(SCREENSHOTS, `${browser}-${locale}-top.png`),
      });
      for (const [index, name] of [
        "react-19",
        "reverse",
        "english",
      ].entries()) {
        await answers.nth(index).scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(SCREENSHOTS, `${browser}-${locale}-${name}.png`),
        });
      }
    }

    // Each Block has the same type in both languages, and Arabic differs from Latin.
    expect(fonts.ar).toEqual(fonts.en);
    expect(fonts.en[0]).not.toBe(fonts.en[2]);

    // The composer's width is the same in both: only its sides are swapped.
    const composerArabic = await getBox(getComposer(page));
    expect(Math.abs(composerArabic.width - composerEnglish.width)).toBeLessThan(
      2,
    );
  });

  for (const locale of ["en", "ar"] as const) {
    test.describe(`on a phone in /${locale}/chat`, () => {
      test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

      test("keeps the header's buttons in view and apart", async ({
        page,
      }, testInfo) => {
        mkdirSync(SCREENSHOTS, { recursive: true });
        await openChat(page, locale);
        await askAndWait(page, REVERSE_TEXT);

        const header = page.locator("header").first();
        const boxes = await Promise.all(
          (await header.getByRole("button").all()).map((button) =>
            button.boundingBox(),
          ),
        );
        const shown = boxes.filter((box) => box !== null);

        expect(shown.length).toBeGreaterThanOrEqual(3);
        for (const box of shown) {
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(390);
        }
        for (const [index, a] of shown.entries()) {
          for (const b of shown.slice(index + 1)) {
            const isApart =
              a.x + a.width <= b.x + 0.5 || b.x + b.width <= a.x + 0.5;

            expect(
              isApart || a.y + a.height <= b.y || b.y + b.height <= a.y,
            ).toBe(true);
          }
        }
        expect(await hasNoSideways(page)).toBe(true);
        await page.screenshot({
          path: path.join(
            SCREENSHOTS,
            `${testInfo.project.name}-${locale}-phone.png`,
          ),
        });
      });
    });
  }
});

test.describe("switching language while an Answer streams", () => {
  const CASES = [
    {
      from: "en",
      to: "ar",
      question: LONG_ENGLISH,
      ending: "Server Components",
    },
    { from: "ar", to: "en", question: REVERSE_TEXT, ending: "توثيق MDN" },
  ] as const;

  for (const { from, to, question, ending } of CASES) {
    test(`keeps it streaming and the page in place, /${from} to /${to}`, async ({
      page,
    }) => {
      await openChat(page, from);
      await ask(page, question);
      const answer = getAnswers(page).last();
      const scrollArea = page.locator("[data-scroll-area]");

      // Enough of it has arrived for the page to scroll.
      await expect
        .poll(
          () =>
            scrollArea.evaluate(
              (area) => area.scrollHeight - area.clientHeight,
            ),
          { timeout: 30_000 },
        )
        .toBeGreaterThan(150);
      // Leave the bottom, so the page doesn't follow the Answer.
      await scrollArea.hover();
      await page.mouse.wheel(0, -100);
      await expect
        .poll(() => scrollArea.evaluate((a) => a.scrollTop))
        .toBeLessThan(
          await scrollArea.evaluate(
            (a) => a.scrollHeight - a.clientHeight - 20,
          ),
        );
      await expect(page.getByRole("button", { name: REGENERATE })).toBeHidden();

      const message = page.getByText(question, { exact: true });
      const before = {
        scrollTop: await scrollArea.evaluate((area) => area.scrollTop),
        messageTop: (await getBox(message)).y,
        length: (await answer.innerText()).length,
      };
      const element = await answer.elementHandle();

      await switchTo(page, to);

      // The same element is still there, and it goes on growing.
      expect(await element!.evaluate((node) => node.isConnected)).toBe(true);
      await expect
        .poll(async () => (await answer.innerText()).length)
        .toBeGreaterThan(before.length);
      const after = {
        scrollTop: await scrollArea.evaluate((area) => area.scrollTop),
        messageTop: (await getBox(message)).y,
      };

      expect(
        Math.abs(after.scrollTop - before.scrollTop),
        JSON.stringify({ before, after }),
      ).toBeLessThan(2);
      expect(
        Math.abs(after.messageTop - before.messageTop),
        JSON.stringify({ before, after }),
      ).toBeLessThan(2);

      // It ends, and the Conversation is in the new language.
      await waitForTheEnd(page);
      await expect(answer).toContainText(ending);
      await expect(getAnswers(page)).toHaveCount(1);
      await expectLocale(page, to);
    });
  }
});

test.describe("direction by majority in the built app", () => {
  test("an Arabic paragraph that opens with an English term reads right to left in an Answer", async ({
    page,
  }) => {
    await openChat(page, "en");
    await askAndWait(page, REACT_19);
    const answer = getAnswers(page).last();

    // It opens with "React 19", and is Arabic from the second word on.
    const closing = getBlock(answer, /^React 19 يجعل/);
    await expectDir(closing, "rtl");

    await switchTo(page, "ar");
    await expectDir(closing, "rtl");
  });

  for (const locale of ["en", "ar"] as const) {
    test(`an Arabic line that opens with an English term reads right to left in the composer and in the sent Message, in /${locale}`, async ({
      page,
    }) => {
      await openChat(page, locale);
      const composer = getComposer(page);
      await expect(composer).toHaveAttribute("contenteditable", "true");
      await composer.click();
      await page.keyboard.type(ARABIC_AFTER_ENGLISH);

      // While it is being typed, once it has its first words.
      await expectDir(composer.locator("p").first(), "rtl");

      await page.keyboard.press("Enter");
      const sent = page
        .getByRole("article", { name: USER_MESSAGE })
        .last()
        .locator(BLOCK)
        .first();

      await expectDir(sent, "rtl");
    });
  }

  for (const locale of ["en", "ar"] as const) {
    test(`no Block changes direction more than once while it streams, in /${locale}`, async ({
      page,
    }) => {
      await openChat(page, locale);
      // Writes down the directions of every Block of every Answer, each frame.
      await page.evaluate(() => {
        const history: string[][] = [];
        const frame = () => {
          const blocks = document.querySelectorAll(
            "article[aria-label] [data-markdown-block]",
          );

          blocks.forEach((block, index) => {
            const dir = `${block.getAttribute("dir")}/${block.getAttribute("lang")}`;
            const seen = (history[index] ??= []);

            if (seen.at(-1) !== dir) {
              seen.push(dir);
            }
          });
          requestAnimationFrame(frame);
        };

        (window as unknown as { dirHistory: string[][] }).dirHistory = history;
        requestAnimationFrame(frame);
      });

      await askAndWait(page, REVERSE_TEXT);

      const history = await page.evaluate(
        () => (window as unknown as { dirHistory: string[][] }).dirHistory,
      );

      expect(history.length).toBeGreaterThan(5);
      for (const seen of history) {
        // At most one change: never one way, then the other, then back.
        expect(seen.length).toBeLessThanOrEqual(2);
      }
    });
  }
});
