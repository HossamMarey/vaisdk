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

/** A draft with every kind of Markdown in it. */
const DRAFTS: Record<string, string[]> = {
  en: [
    "a **bold** *italic* ~~gone~~ `code` end",
    "[docs](https://example.com) <https://sahm.example>",
    "## Title",
    "- item",
    "1. first",
    "> quoted",
    "```ts",
    "const a = 1;",
    "```",
    "last",
  ],
  ar: [
    "هذه **غليظة** *مائلة* ~~محذوفة~~ `شيفرة` هنا",
    "[المستندات](https://example.com) هنا",
    "## عنوان",
    "- عنصر",
    "1. أول",
    "> اقتباس",
    "```ts",
    "const a = 1;",
    "```",
    "النهاية",
  ],
};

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

/** Does `send`, and gives back the text of the Message it sent. */
const readSentText = async (page: Page, send: () => Promise<unknown>) => {
  const request = page.waitForRequest("**/api/chat");
  await send();
  const { messages } = (await request).postDataJSON() as {
    messages: { parts: { type: string; text?: string }[] }[];
  };

  return messages.at(-1)?.parts.find(({ type }) => type === "text")?.text;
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

/** Which line the cursor is on, how far along, and which way the line runs. */
const readCursor = (composer: Locator) =>
  composer.evaluate((box) => {
    const { focusNode, focusOffset } = getSelection()!;
    const lines = [...box.querySelectorAll("p")];
    const line = lines.findIndex((element) => element.contains(focusNode));
    const before = document.createRange();
    before.setStart(lines[line]!, 0);
    before.setEnd(focusNode!, focusOffset);

    return {
      line,
      offset: before.toString().length,
      direction: getComputedStyle(lines[line]!).direction,
    };
  });

/**
 * Presses the arrow that goes one way, as it is in the cursor's line, until the
 * cursor arrives. `presses` is one for each character, so a cursor that gets
 * stuck anywhere never arrives.
 */
const walk = async (
  page: Page,
  composer: Locator,
  way: "back" | "on",
  presses: number,
  hasArrived: (cursor: { line: number; offset: number }) => boolean,
) => {
  for (let count = 0; count <= presses; count += 1) {
    const cursor = await readCursor(composer);

    if (hasArrived(cursor)) {
      return;
    }
    await page.keyboard.press(
      ARROWS[cursor.direction === "rtl" ? "ar" : "en"]![way],
    );
  }
  throw new Error(
    `The cursor stopped at ${JSON.stringify(await readCursor(composer))}`,
  );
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

    test("sends exactly what was typed", async ({ page }) => {
      await openEditor(page, locale, copy);
      const draft = DRAFTS[locale]!;

      await typeLines(page, draft);
      const sent = await readSentText(page, () => page.keyboard.press("Enter"));

      expect(sent).toBe(draft.join("\n"));
    });

    test("moves the cursor from the start to the end without getting stuck", async ({
      page,
    }) => {
      // WebKit takes a while over each of a hundred-odd key presses.
      test.slow();
      const composer = await openEditor(page, locale, copy);
      const draft = DRAFTS[locale]!;
      const text = draft.join("\n");
      await typeLines(page, draft);
      await press(page, "ArrowUp", draft.length * 2);
      await page.keyboard.press("Home");

      await walk(page, composer, "on", text.length, ({ line, offset }) => {
        return line === draft.length - 1 && offset === draft.at(-1)!.length;
      });
      await page.keyboard.type("X");

      const sent = await readSentText(page, () => page.keyboard.press("Enter"));
      expect(sent).toBe(`${text}X`);
    });

    test("moves the cursor from the end to the start without getting stuck", async ({
      page,
    }) => {
      // WebKit takes a while over each of a hundred-odd key presses.
      test.slow();
      const composer = await openEditor(page, locale, copy);
      const draft = DRAFTS[locale]!;
      const text = draft.join("\n");
      await typeLines(page, draft);

      await walk(page, composer, "back", text.length, ({ line, offset }) => {
        return line === 0 && offset === 0;
      });
      await page.keyboard.type("X");

      const sent = await readSentText(page, () => page.keyboard.press("Enter"));
      expect(sent).toBe(`X${text}`);
    });

    test("keeps the text still under the pointer until a click is over", async ({
      page,
    }) => {
      const { before, styled, after } = copy;
      const composer = await openEditor(page, locale, copy);
      const line = composer.locator("p").first();
      await typeLines(page, [`${before} **${styled}** ${after}`, ""]);

      await findText(composer, styled).hover();
      await page.mouse.down();
      // Long enough for the cursor to have moved there.
      await page.waitForTimeout(200);
      await expectToShow(line, `${before} ${styled} ${after}`);
      await page.mouse.up();

      await expectToShow(line, `${before} **${styled}** ${after}`);
      expect(await page.evaluate(() => getSelection()?.toString())).toBe("");
    });

    /**
     * Composes words the way an input method does, one step at a time, and
     * counts the compositions that started and ended.
     */
    const openInputMethod = async (page: Page, composer: Locator) => {
      await composer.evaluate((box) => {
        for (const type of ["compositionstart", "compositionend"]) {
          box.addEventListener(type, () => {
            box.dataset[type] = String(Number(box.dataset[type] ?? 0) + 1);
          });
        }
      });
      const session = await page.context().newCDPSession(page);

      return {
        compose: async (text: string) => {
          await session.send("Input.imeSetComposition", {
            text,
            selectionStart: text.length,
            selectionEnd: text.length,
          });
          // Long enough for the editor to have read it.
          await page.waitForTimeout(100);
        },
        commit: (text: string) => session.send("Input.insertText", { text }),
        /** One composition has started, and it hasn't been cut short. */
        expectStillComposing: async () => {
          await expect(composer).toHaveAttribute("data-compositionstart", "1");
          await expect(composer).not.toHaveAttribute(
            "data-compositionend",
            /./,
          );
        },
      };
    };

    const CHROMIUM_ONLY = "Only Chromium can be told to compose a word.";

    test("leaves an IME word alone until it is finished", async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== "chromium", CHROMIUM_ONLY);
      const composer = await openEditor(page, locale, copy);
      const line = composer.locator("p").first();
      const inputMethod = await openInputMethod(page, composer);
      await page.keyboard.type(`**${copy.before}`);

      // The word being composed closes the bold.
      for (const word of ["ك", "كل", "كلمة", "كلمة**"]) {
        await inputMethod.compose(word);
        await expectToShow(line, `**${copy.before}${word}`);
        await expect(composer.locator("p span")).toHaveCount(0);
      }
      await inputMethod.expectStillComposing();
      await inputMethod.commit("كلمة**");

      await expect(findText(composer, `${copy.before}كلمة`)).toHaveCSS(
        "font-weight",
        "600",
      );
      const sent = await readSentText(page, () => page.keyboard.press("Enter"));
      expect(sent).toBe(`**${copy.before}كلمة**`);
    });

    test("hides no markers while a word is composed beside them", async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== "chromium", CHROMIUM_ONLY);
      const composer = await openEditor(page, locale, copy);
      const line = composer.locator("p").first();
      const inputMethod = await openInputMethod(page, composer);
      await page.keyboard.type(`**${copy.styled}**`);

      for (const word of ["ك", "كل", "كلمة"]) {
        await inputMethod.compose(word);
        // The cursor has left the bold, but its markers wait for the word.
        await expectToShow(line, `**${copy.styled}**${word}`);
      }
      await inputMethod.expectStillComposing();
      await inputMethod.commit("كلمة");

      await expectToShow(line, `${copy.styled}كلمة`);
      const sent = await readSentText(page, () => page.keyboard.press("Enter"));
      expect(sent).toBe(`**${copy.styled}**كلمة`);
    });
  });
}
