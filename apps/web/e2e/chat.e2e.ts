/** The chat in the built app, in a real browser and in Demo mode. */
import { expect, test, type Locator } from "@playwright/test";

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    suggestion:
      "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step",
    answer: "Answer",
    answerEnding: "So the solutions are",
    regenerate: "Regenerate",
    connect: "Connect a real AI",
    find: "Find in conversation",
    settings: "AI settings",
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    suggestion: "اكتب دالة TypeScript لعكس نص عربي وإنجليزي مختلط واشرحها",
    answer: "الإجابة",
    answerEnding: "التفاصيل في توثيق MDN.",
    regenerate: "إعادة التوليد",
    connect: "اربط ذكاءً اصطناعيًا حقيقيًا",
    find: "البحث في المحادثة",
    settings: "إعدادات الذكاء الاصطناعي",
  },
};

for (const [locale, copy] of Object.entries(LOCALES)) {
  test(`a Starter suggestion's Scripted answer finishes in /${locale}/chat`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/chat`);
    await page.getByRole("button", { name: copy.tryDemo }).click();

    await page.getByRole("button", { name: copy.suggestion }).click();

    // The replay runs at the speed a person sees, so it takes several seconds.
    await expect(
      page.getByRole("article", { name: copy.answer }),
    ).toContainText(copy.answerEnding, { timeout: 45_000 });
    // Offered only once the Answer is no longer streaming.
    await expect(
      page.getByRole("button", { name: copy.regenerate }),
    ).toBeVisible();
  });
}

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  const getMiddle = async (target: Locator) => {
    const box = (await target.boundingBox())!;

    return box.y + box.height / 2;
  };

  for (const [locale, copy] of Object.entries(LOCALES)) {
    test(`keeps find and settings on the title's line in /${locale}/chat`, async ({
      page,
    }) => {
      await page.goto(`/${locale}/chat`);
      await page.getByRole("button", { name: copy.tryDemo }).click();
      // It arrives with Demo mode, and is the wide part of the header.
      await expect(
        page.getByRole("button", { name: copy.connect }),
      ).toBeVisible();
      const title = await getMiddle(page.getByRole("heading", { level: 1 }));

      for (const name of [copy.find, copy.settings]) {
        const button = await getMiddle(page.getByRole("button", { name }));

        expect(Math.abs(button - title), name).toBeLessThan(8);
      }
    });
  }

  test("cuts a long search query short at its end, in /ar/chat", async ({
    page,
  }) => {
    await page.goto("/ar/chat");
    await page.getByRole("button", { name: LOCALES.ar.tryDemo }).click();

    await page
      .getByRole("button", {
        name: "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر",
      })
      .click();

    // Read the moment the card appears: the search is soon over. The query is
    // English, so it reads from the left even on a right-to-left page.
    const start = await page.waitForFunction(() => {
      const card = document.querySelector("[aria-busy='true']");
      const query = card?.querySelector("bdi")?.firstChild;

      if (!card || !query) {
        return null;
      }
      const range = document.createRange();
      range.setStart(query, 0);
      range.setEnd(query, 1);

      return {
        letter: range.getBoundingClientRect().left,
        card: card.getBoundingClientRect().left,
      };
    });
    const { letter, card } = (await start.jsonValue())!;

    expect(letter).toBeGreaterThanOrEqual(card);
  });
});
