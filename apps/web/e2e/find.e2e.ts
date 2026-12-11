/** Finding text in the Conversation, in the built app. */
import { expect, test, type Page } from "@playwright/test";

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    composer: "Message",
    stop: "Stop",
    find: "Find in conversation",
    previous: "Previous match",
    next: "Next match",
    close: "Close find",
    showLess: "Show less",
    count: (current: number | string, total: number | string) =>
      `${current} of ${total}`,
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    composer: "الرسالة",
    stop: "إيقاف",
    find: "البحث في المحادثة",
    previous: "النتيجة السابقة",
    next: "النتيجة التالية",
    close: "إغلاق البحث",
    showLess: "عرض أقل",
    count: (current: number | string, total: number | string) =>
      `${current} من ${total}`,
  },
} as const;

type Locale = keyof typeof LOCALES;

const getScrollArea = (page: Page) => page.locator("[data-scroll-area]");
const getBox = (page: Page, locale: Locale = "en") =>
  page.getByRole("textbox", { name: LOCALES[locale].find });
const getCount = (page: Page) => page.getByRole("search").getByRole("status");

const getDistanceFromBottom = (page: Page) =>
  getScrollArea(page).evaluate(
    (area) => area.scrollHeight - area.clientHeight - area.scrollTop,
  );

const open = async (page: Page, path: string, locale: Locale = "en") => {
  await page.goto(`/${locale}/${path}`);
  await page.getByRole("button", { name: LOCALES[locale].tryDemo }).click();
};

const openLongConversation = async (page: Page, locale: Locale = "en") => {
  await open(page, "long-conversation", locale);
  await expect.poll(() => getDistanceFromBottom(page)).toBeLessThan(2);
};

/**
 * Sends a Message, and stops its Answer so that nothing else arrives. The
 * Answer follows its streaming for as long as it takes Stop to land, which
 * under load moves the Message's first lines out of view, and find starts at
 * the first match in or below the view. So it ends scrolled back to the top,
 * where "1 of N" is the first match, however long the Answer got.
 */
const sendAndStop = async (page: Page, text: string, locale: Locale = "en") => {
  const copy = LOCALES[locale];
  const composer = page.getByRole("textbox", { name: copy.composer });

  await composer.fill(text);
  await page.getByRole("button", { name: /^(Send|إرسال)$/ }).click();
  await page.getByRole("button", { name: copy.stop }).click();
  await expect(page.getByRole("button", { name: copy.stop })).toHaveCount(0);
  // As a person does, so that following lets go and doesn't take it back.
  await getScrollArea(page).hover();
  await page.mouse.wheel(0, -10_000);
  await expect
    .poll(() => getScrollArea(page).evaluate((area) => area.scrollTop))
    .toBe(0);
};

/**
 * The current match as the person sees it: its text, whether all of it is in
 * view, inside any box that scrolls too, and its Message's place.
 */
const readCurrentMatch = (page: Page) =>
  page.evaluate(() => {
    const [range] = [...(CSS.highlights.get("find-current") ?? [])] as Range[];

    if (!range) {
      return null;
    }
    const rect = range.getBoundingClientRect();
    let isInView = rect.width > 0;

    for (
      let box = range.startContainer.parentElement;
      box && box !== document.body;
      box = box.parentElement
    ) {
      const { overflowX, overflowY } = getComputedStyle(box);

      if (overflowX === "visible" && overflowY === "visible") {
        continue;
      }
      const view = box.getBoundingClientRect();

      isInView &&=
        rect.top >= view.top - 1 &&
        rect.bottom <= view.bottom + 1 &&
        rect.left >= view.left - 1 &&
        rect.right <= view.right + 1;
    }
    const row =
      range.startContainer.parentElement?.closest("[data-message-id]");

    return {
      text: range.toString(),
      isInView,
      position: Number(row?.getAttribute("aria-posinset")),
    };
  });

const expectCurrentInView = (page: Page, text: string) =>
  expect
    .poll(() => readCurrentMatch(page))
    .toMatchObject({ text, isInView: true });

test("reaches a Message that is off screen, and opens it if it's folded", async ({
  page,
}) => {
  await openLongConversation(page);
  await page.keyboard.press("ControlOrMeta+f");
  await expect(getBox(page)).toBeFocused();

  // Only in the person's long Messages, far down in their hidden part.
  await getBox(page).fill("android phones");

  await expect(getCount(page)).toHaveText(/^\d+ of \d+$/);
  await expectCurrentInView(page, "Android phones");
  const first = (await readCurrentMatch(page))!.position;
  const row = page.locator(`[data-message-id][aria-posinset="${first}"]`);

  await expect(
    row.getByRole("button", { name: LOCALES.en.showLess }),
  ).toBeAttached();

  await getBox(page).press("Enter");

  await expectCurrentInView(page, "Android phones");
  expect((await readCurrentMatch(page))!.position).not.toBe(first);

  await getBox(page).press("Shift+Enter");

  await expectCurrentInView(page, "Android phones");
  await expect
    .poll(async () => (await readCurrentMatch(page))?.position)
    .toBe(first);
});

test("starts at the first match in or below the view, and wraps around", async ({
  page,
}) => {
  await openLongConversation(page);
  await page.getByRole("button", { name: LOCALES.en.find }).click();

  // In the last Answers and the first ones alike.
  await getBox(page).fill("the");

  await expect(getCount(page)).toHaveText(/^\d+ of \d+$/);
  const [current, total] = (await getCount(page).innerText())
    .split(" of ")
    .map(Number) as [number, number];

  // Near the end, where the person was.
  expect(current).toBeGreaterThan(total * 0.9);
  await expect
    .poll(async () => (await readCurrentMatch(page))?.position)
    .toBeGreaterThan(190);
});

for (const locale of Object.keys(LOCALES) as Locale[]) {
  const copy = LOCALES[locale];

  test(`finds Arabic typed with and without diacritics in /${locale}/chat`, async ({
    page,
  }) => {
    await open(page, "chat", locale);
    await sendAndStop(
      page,
      "الزَّنْبَقَةُ البيضاء، ثم الزنبقة الصفراء، ثم الزنـبـقـة.",
      locale,
    );
    await page.getByRole("button", { name: copy.find }).click();

    await getBox(page, locale).fill("الزنبقة");

    await expect(getCount(page)).toHaveText(copy.count(1, 3));
    await expectCurrentInView(page, "الزَّنْبَقَةُ");

    await getBox(page, locale).fill("الزَّنْبَقَة");

    await expect(getCount(page)).toHaveText(copy.count(1, 3));
    await page.getByRole("button", { name: copy.next }).click();
    await expect(getCount(page)).toHaveText(copy.count(2, 3));
    await expectCurrentInView(page, "الزنبقة");

    await page.getByRole("button", { name: copy.close }).click();

    await expect(getBox(page, locale)).toHaveCount(0);
    await expect(page.getByRole("button", { name: copy.find })).toBeFocused();
  });
}

test("highlights every match it counts, and Esc closes it", async ({
  page,
}) => {
  await open(page, "chat");
  await sendAndStop(
    page,
    [
      "A needle, a **need**le and a [needle](https://example.com/needle).",
      "- needle\n- `needle`",
      "| needle | b |\n| --- | --- |\n| c | needle |",
      "```\nneedle\n```",
      "$needle$",
      "```mermaid\ngraph TD\n  needle --> b\n```",
    ].join("\n\n"),
  );
  const composer = page.getByRole("textbox", { name: LOCALES.en.composer });
  await composer.focus();
  await page.keyboard.press("ControlOrMeta+f");

  await getBox(page).fill("needle");

  await expect(getCount(page)).toHaveText("1 of 8");
  const highlighted = () =>
    page.evaluate(() =>
      [...(CSS.highlights.get("find-match") ?? [])].map(String),
    );
  await expect.poll(highlighted).toEqual(Array(8).fill("needle"));
  for (let match = 2; match <= 8; match++) {
    await getBox(page).press("Enter");
    await expect(getCount(page)).toHaveText(`${match} of 8`);
    await expectCurrentInView(page, "needle");
  }

  await getBox(page).press("Escape");

  await expect(composer).toBeFocused();
  await expect.poll(highlighted).toEqual([]);
});

test("scrolls inside a code block and a table to reach a match", async ({
  page,
}) => {
  await open(page, "chat");
  const wide = "wide ".repeat(60);
  await sendAndStop(
    page,
    [
      `\`\`\`\n${wide}needle\n\`\`\``,
      `| ${Array(14).fill("column").join(" | ")} | needle |`,
    ].join("\n\n") + `\n|${" --- |".repeat(15)}`,
  );
  await page.getByRole("button", { name: LOCALES.en.find }).click();

  await getBox(page).fill("needle");

  await expect(getCount(page)).toHaveText("1 of 2");
  await expectCurrentInView(page, "needle");
  await getBox(page).press("Enter");
  await expect(getCount(page)).toHaveText("2 of 2");
  await expectCurrentInView(page, "needle");
});

test("stops following the Answer once it has moved to a match", async ({
  page,
}) => {
  await open(page, "chat");
  const composer = page.getByRole("textbox", { name: LOCALES.en.composer });
  await composer.fill("Replay the long answer for the rendering benchmark");
  await composer.press("Enter");
  // Long enough that following has moved the question out of view.
  await expect
    .poll(() => getScrollArea(page).evaluate((area) => area.scrollTop), {
      timeout: 30_000,
    })
    .toBeGreaterThan(200);
  await page.getByRole("button", { name: LOCALES.en.find }).click();

  await getBox(page).fill("for the rendering benchmark");

  await expectCurrentInView(page, "for the rendering benchmark");
  const { top, height } = await getScrollArea(page).evaluate((area) => ({
    top: area.scrollTop,
    height: area.scrollHeight,
  }));
  await expect
    .poll(() => getScrollArea(page).evaluate((area) => area.scrollHeight), {
      timeout: 30_000,
    })
    .toBeGreaterThan(height + 200);
  expect(
    await getScrollArea(page).evaluate((area) => area.scrollTop),
  ).toBeCloseTo(top, -1);
});

test("counts and scrolls in a browser that can't highlight", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "Highlight");
  });
  await openLongConversation(page);
  await page.getByRole("button", { name: LOCALES.en.find }).click();

  await getBox(page).fill("android phones");

  await expect(getCount(page)).toHaveText(/^1 of \d+$/);
  await expect(
    page
      .locator("[data-message-id]")
      .getByText("mid-range Android phones")
      .first(),
  ).toBeInViewport();
});

test.describe("on a phone", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });

  for (const locale of Object.keys(LOCALES) as Locale[]) {
    const copy = LOCALES[locale];

    test(`has a find button in the header, and large buttons in /${locale}`, async ({
      page,
    }) => {
      await open(page, "chat", locale);
      const button = page.getByRole("button", { name: copy.find });
      await button.tap();

      await expect(getBox(page, locale)).toBeFocused();
      for (const name of [copy.find, copy.previous, copy.next, copy.close]) {
        const box = await page.getByRole("button", { name }).boundingBox();

        expect(box!.width, name).toBeGreaterThanOrEqual(44);
        expect(box!.height, name).toBeGreaterThanOrEqual(44);
      }
      // Nothing sticks out of the screen.
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(390);
    });
  }
});
