/** The chat in the built app, in a real browser and in Demo mode. */
import { expect, test } from "@playwright/test";

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    suggestion:
      "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step",
    answer: "Answer",
    answerEnding: "So the solutions are",
    regenerate: "Regenerate",
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    suggestion: "اكتب دالة TypeScript لعكس نص عربي وإنجليزي مختلط واشرحها",
    answer: "الإجابة",
    answerEnding: "التفاصيل في توثيق MDN.",
    regenerate: "إعادة التوليد",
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
