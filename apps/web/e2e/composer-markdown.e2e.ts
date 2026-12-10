/** Live Markdown in the composer: styled as it's typed, in a real browser. */
import { expect, test, type Locator, type Page } from "@playwright/test";

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    composer: "Message",
    before: "a",
    styled: "bold",
    after: "word",
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    composer: "الرسالة",
    before: "هذه",
    styled: "غليظة",
    after: "كلمة",
  },
};

type Copy = (typeof LOCALES)["en"];

/** The composer's editor, once it has taken the plain box's place. */
const openEditor = async (page: Page, locale: string, copy: Copy) => {
  await page.goto(`/${locale}/chat`);
  await page.getByRole("button", { name: copy.tryDemo }).click();
  const composer = page.getByRole("textbox", { name: copy.composer });
  await expect(composer).toHaveAttribute("contenteditable", "true");
  await composer.click();

  return composer;
};

/** What the person sees of a line, without what is hidden in it. */
const expectToShow = (line: Locator, text: string) =>
  expect(line).toHaveText(text, { useInnerText: true });

/** The element that holds exactly `text`. */
const findText = (composer: Locator, text: string) =>
  composer.getByText(text, { exact: true });

const press = async (page: Page, key: string, count: number) => {
  for (let step = 0; step < count; step += 1) {
    await page.keyboard.press(key);
  }
};

/** The arrow that goes back and the one that goes on, in text of a locale. */
const ARROWS: Record<string, { back: string; on: string }> = {
  en: { back: "ArrowLeft", on: "ArrowRight" },
  ar: { back: "ArrowRight", on: "ArrowLeft" },
};

for (const [locale, copy] of Object.entries(LOCALES)) {
  test.describe(`live Markdown in /${locale}/chat`, () => {
    test("styles bold, and shows its markers only around the cursor", async ({
      page,
    }) => {
      const { before, styled, after } = copy;
      const composer = await openEditor(page, locale, copy);
      const line = composer.locator("p").first();

      await page.keyboard.type(`${before} **${styled}** ${after}`);

      await expect(findText(composer, styled)).toHaveCSS("font-weight", "600");
      await expectToShow(line, `${before} ${styled} ${after}`);

      // Back to just after the closing markers.
      await press(page, ARROWS[locale]!.back, after.length + 1);
      await expectToShow(line, `${before} **${styled}** ${after}`);

      await page.keyboard.press("End");
      await expectToShow(line, `${before} ${styled} ${after}`);
    });
  });
}
