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

interface InlineKind {
  name: string;
  write: (word: string) => string;
  /** A CSS property of the styled word, and its value in each locale. */
  css: [string, Record<string, string | RegExp>];
}

const INLINE_KINDS: InlineKind[] = [
  {
    name: "bold",
    write: (word) => `**${word}**`,
    css: ["font-weight", { en: "600", ar: "600" }],
  },
  {
    name: "italic",
    write: (word) => `*${word}*`,
    css: ["font-style", { en: "italic", ar: "normal" }],
  },
  // Arabic has no italic, so emphasis is drawn heavier.
  {
    name: "italic in Arabic type",
    write: (word) => `_${word}_`,
    css: ["font-weight", { en: "400", ar: "600" }],
  },
  {
    name: "strikethrough",
    write: (word) => `~~${word}~~`,
    css: ["text-decoration-line", { en: "line-through", ar: "line-through" }],
  },
  {
    name: "inline code",
    write: (word) => `\`${word}\``,
    css: ["font-family", { en: /JetBrains Mono/, ar: /JetBrains Mono/ }],
  },
  {
    name: "a link",
    write: (word) => `[${word}](https://example.com/page)`,
    css: ["text-decoration-line", { en: "underline", ar: "underline" }],
  },
  {
    name: "an address in angle brackets",
    write: (word) => `<https://${word}.example>`,
    css: ["text-decoration-line", { en: "underline", ar: "underline" }],
  },
];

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
    for (const { name, write, css } of INLINE_KINDS) {
      test(`styles ${name}, and shows its markers only around the cursor`, async ({
        page,
      }) => {
        const { before, after } = copy;
        // An address is written in Latin letters in both languages.
        const word = name.includes("address") ? "sahm" : copy.styled;
        const shown = name.includes("address")
          ? `https://${word}.example`
          : word;
        const source = write(word);
        const composer = await openEditor(page, locale, copy);
        const line = composer.locator("p").first();

        await page.keyboard.type(`${before} ${source} ${after}`);

        const [property, values] = css;
        await expect(findText(composer, shown)).toHaveCSS(
          property,
          values[locale]!,
        );
        await expectToShow(line, `${before} ${shown} ${after}`);

        // Back to just after the closing markers.
        await press(page, ARROWS[locale]!.back, after.length + 1);
        await expectToShow(line, `${before} ${source} ${after}`);

        await page.keyboard.press("End");
        await expectToShow(line, `${before} ${shown} ${after}`);
      });
    }
  });
}
