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

/** Types lines the way a person does: Shift+Enter between them. */
const typeLines = async (page: Page, lines: string[]) => {
  for (const [index, line] of lines.entries()) {
    if (index > 0) {
      await page.keyboard.press("Shift+Enter");
    }
    await page.keyboard.type(line);
  }
};

/** What is drawn in front of an element by its style sheet. */
const readBullet = (marker: Locator) =>
  marker.evaluate((element) => getComputedStyle(element, "::before").content);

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

    for (const [marks, sizes] of [
      ["#", { en: "24px", ar: "25px" }],
      ["##", { en: "18px", ar: "19px" }],
      ["###", { en: "15px", ar: "16px" }],
    ] as const) {
      test(`styles a ${marks} heading, and shows its marker only with the cursor on it`, async ({
        page,
      }) => {
        const composer = await openEditor(page, locale, copy);
        const line = composer.locator("p").first();

        await typeLines(page, [`${marks} ${copy.styled}`, copy.after]);

        const heading = findText(composer, copy.styled);
        await expect(heading).toHaveCSS(
          "font-size",
          sizes[locale as keyof typeof sizes],
        );
        await expect(heading).toHaveCSS("font-weight", "600");
        await expectToShow(line, copy.styled);

        await page.keyboard.press("ArrowUp");
        await expectToShow(line, `${marks} ${copy.styled}`);
      });
    }

    test("draws a list's dash as a bullet while the cursor is on another line", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);

      await typeLines(page, [
        `- ${copy.styled}`,
        `* ${copy.after}`,
        copy.before,
      ]);

      const dash = findText(composer, "-");
      const star = findText(composer, "*");
      await expect.poll(() => readBullet(dash)).toBe('"•"');
      await expect.poll(() => readBullet(star)).toBe('"•"');
      // Its own character is see-through: the alpha is 0.
      await expect(dash).toHaveCSS("color", /, 0\)$/);

      await press(page, "ArrowUp", 2);
      await expect.poll(() => readBullet(dash)).toBe("none");
      await expect.poll(() => readBullet(star)).toBe('"•"');
    });

    test("sets a numbered list's numbers apart, and always shows them", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);

      await typeLines(page, [
        `1. ${copy.styled}`,
        `2) ${copy.after}`,
        copy.before,
      ]);

      await expectToShow(composer.locator("p").first(), `1. ${copy.styled}`);
      const [one, two] = [findText(composer, "1."), findText(composer, "2)")];
      const muted = await two.evaluate((el) => getComputedStyle(el).color);
      await expect(one).toHaveCSS("color", muted);
      await expect(composer.locator("p").first()).not.toHaveCSS("color", muted);
    });

    test("styles a quote, and shows its markers only with the cursor in it", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);
      const line = (index: number) => composer.locator("p").nth(index);

      await typeLines(page, [
        `> ${copy.styled}`,
        `> > ${copy.after}`,
        "",
        copy.before,
      ]);

      for (const index of [0, 1]) {
        await expect(line(index)).toHaveCSS("border-inline-start-width", "4px");
      }
      await expect(line(3)).toHaveCSS("border-inline-start-width", "0px");
      await expectToShow(line(0), copy.styled);
      await expectToShow(line(1), copy.after);

      await press(page, "ArrowUp", 3);
      await expectToShow(line(0), `> ${copy.styled}`);
      // The cursor is in the outer quote, and not in the one inside it.
      await expectToShow(line(1), `> ${copy.after}`);

      await page.keyboard.press("ArrowDown");
      await expectToShow(line(0), `> ${copy.styled}`);
      await expectToShow(line(1), `> > ${copy.after}`);
    });

    test("styles a code block, and shows its fences only with the cursor in it", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);
      const line = (index: number) => composer.locator("p").nth(index);
      const lineHeight = async () => (await line(0).boundingBox())?.height;

      await typeLines(page, ["```ts", "const **a** = 1;", "```", copy.after]);

      // Nothing inside is read as Markdown.
      await expectToShow(line(1), "const **a** = 1;");
      await expect(findText(composer, "const **a** = 1;")).toHaveCSS(
        "font-family",
        /JetBrains Mono/,
      );
      await expectToShow(line(0), "");
      await expectToShow(line(2), "");
      // A hidden fence keeps its line, so nothing moves up.
      expect(await lineHeight()).toBeGreaterThan(15);

      await press(page, "ArrowUp", 2);
      await expectToShow(line(0), "```ts");
      await expectToShow(line(2), "```");
    });

    test("keeps code left to right, also in an Arabic draft", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);
      const line = (index: number) => composer.locator("p").nth(index);

      await typeLines(page, [
        "`pnpm dev` ثم العربية",
        "```",
        "// تعليق بالعربية",
        "",
        "```",
        "العربية",
      ]);

      // The code at the start of a line doesn't set the line's direction.
      await expect(line(0)).toHaveCSS("direction", "rtl");
      await expect(line(0)).toHaveAttribute("lang", "ar");
      await expect(findText(composer, "pnpm dev")).toHaveCSS(
        "direction",
        "ltr",
      );
      for (const index of [1, 2, 3, 4]) {
        await expect(line(index)).toHaveCSS("direction", "ltr");
        await expect(line(index)).toHaveAttribute("lang", "en");
      }
      await expect(line(5)).toHaveCSS("direction", "rtl");
    });
  });
}
