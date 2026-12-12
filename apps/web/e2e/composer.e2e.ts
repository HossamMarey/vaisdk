/** The composer's editor, in the built app, in a real browser and in Demo mode. */
import { expect, test, type Locator, type Page } from "@playwright/test";

/** What another app puts on the clipboard: styled HTML, and its text. */
const pasteFromElsewhere = (composer: Locator, text: string, html: string) =>
  composer.evaluate(
    (box, copied) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", copied.text);
      clipboardData.setData("text/html", copied.html);
      box.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData,
          bubbles: true,
          cancelable: true,
        }),
      );
    },
    { text, html },
  );

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    composer: "Message",
    send: "Send",
    typed: ["  Is **this** `exact`?  ", "- first item", "", "the end  "],
    early: "typed before the editor",
    plain: ["one", "two", "three"],
    settings: "AI settings",
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    composer: "الرسالة",
    send: "إرسال",
    typed: ["  هل **هذا** `مطابق` تمامًا؟  ", "- العنصر الأول", "", "النهاية  "],
    early: "كتبت هذا قبل المحرر",
    plain: ["واحد", "اثنان", "ثلاثة"],
    settings: "إعدادات الذكاء الاصطناعي",
  },
};

type Copy = (typeof LOCALES)["en"];

const openChat = async (page: Page, locale: string, copy: Copy) => {
  // Not until "load", which waits for the editor's script when it comes early.
  await page.goto(`/${locale}/chat`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: copy.tryDemo }).click();

  return page.getByRole("textbox", { name: copy.composer });
};

/** The editor, once it has taken the plain box's place. */
const openEditor = async (page: Page, locale: string, copy: Copy) => {
  const composer = await openChat(page, locale, copy);
  await expect(composer).toHaveAttribute("contenteditable", "true");

  return composer;
};

/**
 * Holds back the download of the editor, which is the one script that holds
 * ProseMirror, until `release` or `fail` is called.
 */
const holdEditor = async (page: Page) => {
  let decide: (isDelivered: boolean) => void = () => {};
  const decision = new Promise<boolean>((resolve) => {
    decide = resolve;
  });

  await page.route("**/_next/static/**/*.js", async (route) => {
    const response = await route.fetch();

    if (!(await response.text()).includes("ProseMirror")) {
      await route.fulfill({ response });
    } else if (await decision) {
      await route.fulfill({ response });
    } else {
      await route.abort();
    }
  });

  return { release: () => decide(true), fail: () => decide(false) };
};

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

// A script may still be on its way when a test ends.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

for (const [locale, copy] of Object.entries(LOCALES)) {
  test.describe(`the composer in /${locale}/chat`, () => {
    test("is a labelled multiline text box that sends exactly what was typed", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);
      await expect(composer).toHaveAttribute("aria-multiline", "true");

      await composer.click();
      await typeLines(page, copy.typed);
      const sent = await readSentText(page, () => page.keyboard.press("Enter"));

      expect(sent).toBe(copy.typed.join("\n"));
      await expect(composer).toHaveText("");
    });

    test("pastes only the text, with its line endings as \\n", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);
      await composer.click();
      await page.keyboard.type("[]");
      // "[]" has no letters, so it runs the way the page does: back is leftwards
      // in English and rightwards in Arabic.
      await page.keyboard.press(locale === "ar" ? "ArrowRight" : "ArrowLeft");
      const [first, , , last] = copy.typed;

      await pasteFromElsewhere(
        composer,
        `${first}\r\n\r\n\tindented\r${last}`,
        "<h1><b>styled</b></h1><ul><li>by another app</li></ul>",
      );
      const sent = await readSentText(page, () => page.keyboard.press("Enter"));

      expect(sent).toBe(`[${first}\n\n\tindented\n${last}]`);
    });

    test("copies lines out with one line break between them", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);
      await composer.click();
      await typeLines(page, ["one", "two", "", "three"]);
      await page.keyboard.press("ControlOrMeta+a");

      // The event itself, because a test's WebKit has no clipboard.
      const copied = await composer.evaluate((box) => {
        const clipboardData = new DataTransfer();
        box.dispatchEvent(
          new ClipboardEvent("copy", {
            clipboardData,
            bubbles: true,
            cancelable: true,
          }),
        );
        return clipboardData.getData("text/plain");
      });

      expect(copied).toBe("one\ntwo\n\nthree");
    });

    test("undoes typing and pasting", async ({ page }) => {
      const composer = await openEditor(page, locale, copy);
      await composer.click();
      await page.keyboard.type(copy.early);
      // Typing that stops for half a second is undone on its own.
      await page.waitForTimeout(600);
      await pasteFromElsewhere(composer, " pasted", "");
      await expect(composer).toHaveText(`${copy.early} pasted`);

      await page.keyboard.press("ControlOrMeta+z");
      await expect(composer).toHaveText(copy.early);
      await page.keyboard.press("ControlOrMeta+z");
      await expect(composer).toHaveText("");
      await page.keyboard.press("ControlOrMeta+Shift+z");
      await expect(composer).toHaveText(copy.early);
    });

    test("gives each paragraph its own direction and a matching lang", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);
      await composer.click();
      await typeLines(page, ["English comes first", "ثم العربية", "", "عربي"]);
      const paragraph = (index: number) => composer.locator("p").nth(index);

      await expect(paragraph(0)).toHaveCSS("direction", "ltr");
      await expect(paragraph(0)).toHaveAttribute("lang", "en");
      await expect(paragraph(1)).toHaveCSS("direction", "rtl");
      await expect(paragraph(1)).toHaveAttribute("lang", "ar");
      // With nothing in it to go by, a line runs the way the page does.
      await expect(paragraph(2)).toHaveCSS(
        "direction",
        locale === "ar" ? "rtl" : "ltr",
      );
      await expect(paragraph(3)).toHaveAttribute("lang", "ar");
    });

    test("grows with its text to 40% of the screen's height, then scrolls", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);
      const screenHeight = page.viewportSize()?.height ?? 0;
      const getHeight = async () => (await composer.boundingBox())?.height ?? 0;
      const emptyHeight = await getHeight();

      await composer.click();
      await typeLines(page, ["1", "2", "3", "4"]);
      expect(await getHeight()).toBeGreaterThan(emptyHeight);
      await pasteFromElsewhere(composer, "\nmore".repeat(40), "");

      expect(await getHeight()).toBeCloseTo(screenHeight * 0.4, -1);
      // Scrolled to the cursor, at the end.
      await expect(composer.locator("p").last()).toBeInViewport();
      expect(
        await composer.evaluate(
          (box) => box.scrollHeight - box.scrollTop - box.clientHeight,
        ),
      ).toBeLessThan(5);
    });

    test("loads and pastes without breaking the Content-Security-Policy", async ({
      page,
    }) => {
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
      const composer = await openEditor(page, locale, copy);
      await composer.click();

      await pasteFromElsewhere(
        composer,
        "text",
        '<img src="https://example.com/a.png" onerror="alert(1)">text',
      );

      await expect(composer).toHaveText("text");
      expect(violations).toEqual([]);
    });

    test("leaves alone an Enter that belongs to an input method", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);
      await composer.click();
      await page.keyboard.type(copy.early);
      let requestCount = 0;
      page.on("request", (request) => {
        requestCount += request.url().endsWith("/api/chat") ? 1 : 0;
      });

      // Safari can report the Enter that ends a word with `isComposing` false.
      for (const init of [{ isComposing: true }, { keyCode: 229 }]) {
        const isLeftAlone = await composer.evaluate(
          (box, options) =>
            box.dispatchEvent(
              new KeyboardEvent("keydown", {
                key: "Enter",
                bubbles: true,
                cancelable: true,
                ...options,
              }),
            ),
          init,
        );
        expect(isLeftAlone).toBe(true);
      }

      await expect(composer.locator("p")).toHaveCount(1);
      await expect(composer).toHaveText(copy.early);
      expect(requestCount).toBe(0);
    });

    test("keeps the text, cursor and focus of what was typed before the editor loaded", async ({
      page,
    }) => {
      const editor = await holdEditor(page);
      const composer = await openChat(page, locale, copy);
      await composer.click();
      await typeLines(page, [copy.early, copy.early]);
      // The first word of the second line, selected backwards.
      const start = copy.early.length + 1;
      const end = start + copy.early.indexOf(" ");
      await composer.evaluate(
        (box: HTMLTextAreaElement, range) =>
          box.setSelectionRange(range.start, range.end, "backward"),
        { start, end },
      );

      editor.release();

      await expect(composer).toHaveAttribute("contenteditable", "true");
      await expect(composer).toBeFocused();
      await page.keyboard.type("X");
      const sent = await readSentText(page, () => page.keyboard.press("Enter"));
      expect(sent).toBe(
        `${copy.early}\nX${copy.early.slice(copy.early.indexOf(" "))}`,
      );
    });

    test("keeps what was typed before any script ran", async ({ page }) => {
      // A return visit, so no welcome dialog arrives to cover the composer.
      await page.addInitScript(() =>
        window.localStorage.setItem(
          "sahm.ai-settings.v1",
          JSON.stringify({ state: { settings: { mode: "demo" } }, version: 0 }),
        ),
      );
      let release: () => void = () => {};
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/_next/static/**/*.js", async (route) => {
        await released;
        await route.continue();
      });
      await page.goto(`/${locale}/chat`, { waitUntil: "commit" });
      const composer = page.getByRole("textbox", { name: copy.composer });
      await composer.click();
      await page.keyboard.type(copy.early);

      release();

      await expect(composer).toHaveAttribute("contenteditable", "true");
      await expect(composer).toBeFocused();
      const sent = await readSentText(page, () =>
        page.getByRole("button", { name: copy.send }).click(),
      );
      expect(sent).toBe(copy.early);
    });

    for (const [kind, lines] of [
      ["in the page's language", copy.plain],
      // The same in either UI: an English line, then words too few to leave it.
      ["in Latin script", ["one two three", "two", "three"]],
    ] as const) {
      test(`looks the same before and after the editor takes the plain box's place, with lines ${kind}`, async ({
        page,
      }) => {
        const editor = await holdEditor(page);
        const composer = await openChat(page, locale, copy);

        /** What can be seen of the draft and of the composer around it. */
        const readLook = () =>
          composer.evaluate((box) => {
            const pick = (element: Element, properties: string[]) => {
              const style = getComputedStyle(element);

              return Object.fromEntries(
                properties.map((name) => [name, style.getPropertyValue(name)]),
              );
            };
            const draw = (element: Element, properties: string[]) => {
              const { x, y, width, height } = element.getBoundingClientRect();

              return {
                box: [x, y, width, height].map(Math.round),
                ...pick(element, properties),
              };
            };

            return {
              // The editor draws each line of the text in an element of its own.
              text: pick(box.querySelector("p") ?? box, [
                "font-family",
                "font-size",
                "line-height",
                "color",
                "direction",
              ]),
              draft: draw(box, [
                "background-color",
                "padding",
                "border-width",
                "outline-style",
                "box-shadow",
              ]),
              composer: draw(box.closest("[data-composer]")!, [
                "background-color",
                "border-color",
                "box-shadow",
                "opacity",
                "padding",
              ]),
            };
          });

        await composer.click();
        await typeLines(page, [...lines]);
        // The focus ring fades in.
        await page.waitForTimeout(500);
        const before = await readLook();
        await expect(composer).not.toHaveAttribute("contenteditable", "true");

        editor.release();

        await expect(composer).toHaveAttribute("contenteditable", "true");
        await page.waitForTimeout(500);
        expect(await readLook()).toEqual(before);
      });
    }

    test("isn't faded by its Send button being off while it's empty", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);
      await expect(
        page.getByRole("button", { name: copy.send }),
      ).toBeDisabled();

      const frame = page.locator("[data-composer]");

      await expect(frame).toHaveCSS("opacity", "1");
      const emptyBackground = await frame.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      );
      await composer.fill(copy.early);
      await expect(frame).toHaveCSS("background-color", emptyBackground);
    });

    test("leaves focus where it is when it loads", async ({ page }) => {
      const editor = await holdEditor(page);
      const composer = await openChat(page, locale, copy);
      await composer.fill(copy.early);
      const settings = page.getByRole("button", { name: copy.settings });
      await settings.focus();

      editor.release();

      await expect(composer).toHaveAttribute("contenteditable", "true");
      await expect(composer).toHaveText(copy.early);
      await expect(settings).toBeFocused();
    });

    test("waits for an IME word to be finished before it takes over", async ({
      page,
    }) => {
      const editor = await holdEditor(page);
      const composer = await openChat(page, locale, copy);
      await composer.fill(copy.early);
      await composer.dispatchEvent("compositionstart");

      const download = page.waitForResponse(
        async (response) =>
          response.url().endsWith(".js") &&
          (await response.text()).includes("ProseMirror"),
      );
      editor.release();
      await download;
      // Long enough for the script to run.
      await page.waitForTimeout(1_000);
      await expect(composer).not.toHaveAttribute("contenteditable", "true");

      await composer.dispatchEvent("compositionend");

      await expect(composer).toHaveAttribute("contenteditable", "true");
      await expect(composer).toHaveText(copy.early);
    });

    test("keeps working as a plain box if the editor can't load", async ({
      page,
    }) => {
      const editor = await holdEditor(page);
      const composer = await openChat(page, locale, copy);
      const failure = page.waitForEvent("requestfailed");
      editor.fail();
      await failure;

      await composer.click();
      await typeLines(page, copy.typed);
      const sent = await readSentText(page, () =>
        page.getByRole("button", { name: copy.send }).click(),
      );

      expect(sent).toBe(copy.typed.join("\n"));
      await expect(composer).not.toHaveAttribute("contenteditable", "true");
    });
  });
}
