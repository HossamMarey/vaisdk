/**
 * The Conversation's signature moments (#111): newly arrived Messages rise
 * softly into place (never on initial load or virtualised scroll-back), and a
 * slim cobalt pill caret breathes at the end of the Live block while an Answer
 * streams. Under reduced motion, Messages appear at rest and the caret is static.
 */
import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ timeout: 90_000 });

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    suggestion:
      "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step",
    userLabel: "You",
    answerLabel: "Answer",
    regenerate: "Regenerate",
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    suggestion: "اكتب دالة TypeScript لعكس نص عربي وإنجليزي مختلط واشرحها",
    userLabel: "أنت",
    answerLabel: "الإجابة",
    regenerate: "إعادة التوليد",
  },
} as const;

type LocaleKey = keyof typeof LOCALES;

interface ObservedEntrance {
  id: string;
  hasEnterAttr: boolean;
  animationCount: number;
  opacity: string;
  transform: string;
}

/**
 * Watches `[data-scroll-area]` for newly added Message rows and records their
 * enter state on the very next animation frame, so a 300ms entrance is never
 * missed by Playwright round-trip timing.
 */
const watchEntrances = (page: Page) =>
  page.evaluate(() => {
    const observed: ObservedEntrance[] = [];
    const seen = new Set<string>();
    const area = document.querySelector("[data-scroll-area]");
    if (!area) {
      throw new Error("Missing [data-scroll-area]");
    }

    const recordRow = (row: Element) => {
      const id = row.getAttribute("data-message-id");
      if (!id || seen.has(id)) {
        return;
      }
      seen.add(id);

      requestAnimationFrame(() => {
        const enterEl =
          row.querySelector<HTMLElement>("[data-message-enter]") ??
          (row.firstElementChild as HTMLElement | null);
        if (!enterEl) {
          return;
        }
        const style = getComputedStyle(enterEl);
        observed.push({
          id,
          hasEnterAttr: enterEl.getAttribute("data-message-enter") === "true",
          animationCount: enterEl.getAnimations().length,
          opacity: style.opacity,
          transform: style.transform,
        });
      });
    };

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof Element)) {
            continue;
          }
          if (node.matches("[data-message-id]")) {
            recordRow(node);
          }
          for (const nested of node.querySelectorAll("[data-message-id]")) {
            recordRow(nested);
          }
        }
      }
    });

    observer.observe(area, { childList: true, subtree: true });
    (
      window as unknown as {
        __sahmEntrances?: {
          list: ObservedEntrance[];
          disconnect: () => void;
        };
      }
    ).__sahmEntrances = {
      list: observed,
      disconnect: () => observer.disconnect(),
    };
  });

const readEntrances = (page: Page) =>
  page.evaluate(() => {
    const holder = (
      window as unknown as {
        __sahmEntrances?: { list: ObservedEntrance[] };
      }
    ).__sahmEntrances;

    return holder ? [...holder.list] : [];
  });

/** Reads the computed `::after` caret style on the active Live block, if any. */
const readLiveCaret = (page: Page) =>
  page.evaluate(() => {
    const liveBlock = document.querySelector(
      "[data-markdown-block][data-live]",
    );
    if (!liveBlock) {
      return null;
    }

    // Check the Live block and its direct/nested text descendants for the active ::after caret.
    const candidates = [
      ...liveBlock.querySelectorAll(
        "p:last-child, h1:last-child, h2:last-child, h3:last-child, h4:last-child, h5:last-child, h6:last-child, li:last-child",
      ),
      liveBlock,
    ];

    for (const candidate of candidates) {
      const after = getComputedStyle(candidate, "::after");
      if (after.content && after.content !== "none") {
        return {
          content: after.content,
          width: after.width,
          height: after.height,
          animationName: after.animationName,
          animationDuration: after.animationDuration,
          animationTimingFunction: after.animationTimingFunction,
          opacity: after.opacity,
        };
      }
    }

    return null;
  });

const openDemoChat = async (page: Page, locale: LocaleKey) => {
  await page.goto(`/${locale}/chat`);
  await page.getByRole("button", { name: LOCALES[locale].tryDemo }).click();
};

for (const locale of ["en", "ar"] as const) {
  const copy = LOCALES[locale];

  test(`a sent Message and its Answer enter with motion, and the caret breathes until streaming ends in /${locale}/chat`, async ({
    page,
  }) => {
    await openDemoChat(page, locale);
    await watchEntrances(page);

    await page.getByRole("button", { name: copy.suggestion }).click();

    // Wait for both User Message and Answer to arrive.
    await expect(
      page.getByRole("article", { name: copy.userLabel }),
    ).toBeVisible();
    await expect(
      page.getByRole("article", { name: copy.answerLabel }),
    ).toBeVisible();

    // Live block caret appears while streaming with Motion loop/standard tokens.
    await expect
      .poll(() => readLiveCaret(page), { timeout: 15_000 })
      .toMatchObject({
        width: "4px",
        height: "16px",
        animationName: "sahm-caret-breathe",
        animationDuration: "1.6s",
        animationTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
      });

    // Both newly arrived Messages played their enter animation.
    await expect
      .poll(async () => (await readEntrances(page)).length)
      .toBeGreaterThanOrEqual(2);
    const entrances = await readEntrances(page);
    for (const entry of entrances.slice(0, 2)) {
      expect(entry.hasEnterAttr).toBe(true);
      expect(
        entry.animationCount > 0 ||
          Number(entry.opacity) < 1 ||
          entry.transform !== "none",
      ).toBe(true);
    }

    // Once streaming finishes, the Live block and its caret are gone.
    await expect(
      page.getByRole("button", { name: copy.regenerate }),
    ).toBeVisible({ timeout: 45_000 });
    await expect(page.locator("[data-markdown-block][data-live]")).toHaveCount(
      0,
    );
    expect(await readLiveCaret(page)).toBeNull();

    // Settled Messages sit cleanly at rest (opacity 1, transform none).
    const wrappers = page.locator("[data-message-enter]");
    await expect(wrappers).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      await expect(wrappers.nth(i)).toHaveCSS("opacity", "1");
      await expect(wrappers.nth(i)).toHaveCSS("transform", "none");
    }
  });

  test(`under reduced motion, Messages appear at rest and the caret is static in /${locale}/chat`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openDemoChat(page, locale);
    await watchEntrances(page);

    await page.getByRole("button", { name: copy.suggestion }).click();

    await expect(
      page.getByRole("article", { name: copy.userLabel }),
    ).toBeVisible();
    await expect(
      page.getByRole("article", { name: copy.answerLabel }),
    ).toBeVisible();

    // While streaming, the caret is visible and static (no animation, opacity 0.7).
    await expect
      .poll(() => readLiveCaret(page), { timeout: 15_000 })
      .toMatchObject({
        width: "4px",
        height: "16px",
        animationName: "none",
        opacity: "0.7",
      });

    // Neither Message played an enter animation.
    await expect
      .poll(async () => (await readEntrances(page)).length)
      .toBeGreaterThanOrEqual(2);
    const entrances = await readEntrances(page);
    for (const entry of entrances.slice(0, 2)) {
      expect(entry.hasEnterAttr).toBe(false);
      expect(entry.animationCount).toBe(0);
      expect(entry.opacity).toBe("1");
      expect(entry.transform).toBe("none");
    }

    // When streaming ends, the caret disappears.
    await expect(
      page.getByRole("button", { name: copy.regenerate }),
    ).toBeVisible({ timeout: 45_000 });
    await expect(page.locator("[data-markdown-block][data-live]")).toHaveCount(
      0,
    );
  });
}

test("a saved Conversation and virtualised scroll-back never replay enter animations", async ({
  page,
}) => {
  const scrollArea = page.locator("[data-scroll-area]");
  await page.goto("/en/long-conversation");
  await page.getByRole("button", { name: LOCALES.en.tryDemo }).click();
  await expect
    .poll(() => page.locator("[data-message-id]").count())
    .toBeGreaterThan(1);
  await expect
    .poll(() =>
      scrollArea.evaluate(
        (area) => area.scrollHeight - area.clientHeight - area.scrollTop,
      ),
    )
    .toBeLessThan(2);

  // None of the initial Messages have an enter animation.
  await expect(page.locator("[data-message-enter]")).toHaveCount(0);

  const initialFirstPos = Number(
    await page
      .locator("[data-message-id]")
      .first()
      .getAttribute("aria-posinset"),
  );
  // Target an earlier row that is not mounted yet.
  const earlierPos = Math.max(1, initialFirstPos - 15);
  const earlierRow = page.locator(
    `[data-message-id][aria-posinset="${earlierPos}"]`,
  );
  await expect(earlierRow).toHaveCount(0);

  // Release follow-scroll by wheeling up, then scroll until the earlier row mounts.
  await scrollArea.hover();
  await page.mouse.wheel(0, -400);
  await expect
    .poll(() =>
      scrollArea.evaluate(
        (area) => area.scrollHeight - area.clientHeight - area.scrollTop,
      ),
    )
    .toBeGreaterThan(200);

  await expect(async () => {
    if ((await earlierRow.count()) === 0) {
      await scrollArea.evaluate((area) => {
        area.scrollTop -= area.clientHeight;
      });
    }
    expect(await earlierRow.count()).toBeGreaterThan(0);
  }).toPass({ intervals: [50], timeout: 30_000 });
  await expect(page.locator("[data-message-enter]")).toHaveCount(0);

  await scrollArea.evaluate((area) => {
    area.scrollTop = area.scrollHeight;
  });
  await expect(page.locator("[data-message-enter]")).toHaveCount(0);
});
