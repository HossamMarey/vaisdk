/**
 * A long Conversation in the built app: only the Messages near the view are
 * drawn, and the person can't tell.
 */
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { getRestingScrollTop } from "./get-resting-scroll-top.service";

/** Each test reads a long way through 200 Messages. */
test.describe.configure({ timeout: 90_000 });

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    message: /^(You|Answer)$/,
    edit: "Edit",
    toolCall: /^Searched \d+ sources?$/,
    showFull: "Show full message",
    showLess: "Show less",
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    message: /^(أنت|الإجابة)$/,
    edit: "تعديل",
    toolCall: /^تم البحث في .*(مصدر|مصادر|مصدرين)/,
    showFull: "عرض الرسالة كاملة",
    showLess: "عرض أقل",
  },
} as const;

const getScrollArea = (page: Page) => page.locator("[data-scroll-area]");
const getRows = (page: Page) => page.locator("[data-message-id]");
/** The row of the Message at this place, counted from 1. */
const getRow = (page: Page, position: string) =>
  page.locator(`[data-message-id][aria-posinset="${position}"]`);

const getDistanceFromBottom = (page: Page) =>
  getScrollArea(page).evaluate(
    (area) => area.scrollHeight - area.clientHeight - area.scrollTop,
  );

const open = async (page: Page, locale: keyof typeof LOCALES = "en") => {
  await page.goto(`/${locale}/long-conversation`);
  await page.getByRole("button", { name: LOCALES[locale].tryDemo }).click();
  await expect.poll(() => getRows(page).count()).toBeGreaterThan(1);
  await expect.poll(() => getDistanceFromBottom(page)).toBeLessThan(2);
};

/**
 * Turns the wheel up, as a person leaving the end would, and waits for the view
 * to come to rest.
 */
const leaveTheEnd = async (page: Page) => {
  await getScrollArea(page).hover();
  await page.mouse.wheel(0, -400);
  await expect.poll(() => getDistanceFromBottom(page)).toBeGreaterThan(200);
  await getRestingScrollTop(page);
};

const scrollTo = (page: Page, top: number) =>
  getScrollArea(page).evaluate((area, to) => {
    area.scrollTop = to;
  }, top);

/** Scrolls up a screen at a time until `target` is on the page. */
const scrollUpTo = async (page: Page, target: Locator) => {
  await expect(async () => {
    if ((await target.count()) === 0) {
      await getScrollArea(page).evaluate((area) => {
        area.scrollTop -= area.clientHeight;
      });
    }
    expect(await target.count()).toBeGreaterThan(0);
  }).toPass({ intervals: [50], timeout: 30_000 });
};

/**
 * Scrolls by `distance`, and says how far the Message at the top of the view
 * moved on screen. That is `-distance` unless something jumped.
 */
const scrollAndMeasure = (page: Page, distance: number) =>
  getScrollArea(page).evaluate(async (area, by) => {
    // What the person sees. Code and diagrams keep arriving, and the list
    // corrects the place for them in a resize observer, just before a frame is
    // drawn. Read at any other moment, a row can be where it is never shown.
    // An observer made here runs after the list's.
    const readFrame = <Value>(read: () => Value) =>
      new Promise<Value>((resolve) => {
        requestAnimationFrame(() => {
          const observer = new ResizeObserver(() => {
            observer.disconnect();
            resolve(read());
          });
          observer.observe(area);
        });
      });
    const { row, before } = await readFrame(() => {
      const { top } = area.getBoundingClientRect();
      const first = [...area.querySelectorAll("[data-message-id]")].find(
        (candidate) => candidate.getBoundingClientRect().bottom > top + 1,
      )!;

      return { row: first, before: first.getBoundingClientRect().top };
    });

    area.scrollTop += by;
    // Long enough for what has come into view to be drawn and measured.
    await new Promise((resolve) => setTimeout(resolve, 200));

    return (await readFrame(() => row.getBoundingClientRect().top)) - before;
  }, distance);

for (const [locale, copy] of Object.entries(LOCALES)) {
  test(`opens at the end of 200 Messages, drawing only a few, in /${locale}`, async ({
    page,
  }) => {
    await open(page, locale as keyof typeof LOCALES);

    expect(await getRows(page).count()).toBeLessThan(20);
    await expect(getRow(page, "200")).toBeInViewport();
    await expect(getRow(page, "200")).toHaveAttribute("aria-setsize", "200");
    await expect(
      page.getByRole("article", { name: copy.message }).last(),
    ).toBeInViewport();
  });
}

test("only the Conversation scrolls, never the page around it", async ({
  page,
}) => {
  await open(page);
  // A chart brings a table for screen readers, which must stay inside it.
  const table = page.getByRole("table", { name: "Chart data" }).first();
  await leaveTheEnd(page);
  await scrollUpTo(page, table);

  const extra = await page.evaluate(
    () =>
      document.documentElement.scrollHeight -
      document.documentElement.clientHeight,
  );

  expect(extra).toBe(0);
});

test("never makes the page taller while a diagram is drawn", async ({
  page,
}) => {
  // The page's extra height is only there for the moments Mermaid is drawing,
  // too short for a single read to catch. Read it after every change instead.
  await page.addInitScript(() => {
    const seen = { most: 0 };
    Object.assign(window, { seenPageExtra: seen });
    new MutationObserver(() => {
      const root = document.documentElement;

      seen.most = Math.max(seen.most, root.scrollHeight - root.clientHeight);
    }).observe(document, {
      childList: true,
      subtree: true,
      attributes: true,
    });
  });
  await open(page);
  await leaveTheEnd(page);
  await scrollUpTo(page, page.getByRole("figure", { name: "Diagram" }).first());

  const most = await page.evaluate(
    () =>
      (window as unknown as { seenPageExtra: { most: number } }).seenPageExtra
        .most,
  );

  expect(most).toBe(0);
});

test("nothing jumps while the person scrolls up, and back down", async ({
  page,
}) => {
  await open(page);
  await leaveTheEnd(page);

  for (let step = 0; step < 30; step++) {
    const moved = await scrollAndMeasure(page, -300);

    expect(Math.abs(moved - 300), `step ${step} up`).toBeLessThan(3);
  }
  // Far from the end by now, with the last Message still on the page.
  await expect(getRow(page, "200")).toBeAttached();
  expect(await getRows(page).count()).toBeLessThan(20);

  for (let step = 0; step < 10; step++) {
    const moved = await scrollAndMeasure(page, 300);

    expect(Math.abs(moved + 300), `step ${step} down`).toBeLessThan(3);
  }
});

test("reaches the first Message, and comes back with the button", async ({
  page,
}) => {
  await open(page);
  await leaveTheEnd(page);

  // Twice: the first lands near it, on the heights guessed until then.
  await expect(async () => {
    await scrollTo(page, 0);
    await expect(getRow(page, "1")).toBeInViewport({ timeout: 500 });
  }).toPass();

  await page.getByRole("button", { name: "Scroll to bottom" }).click();

  await expect.poll(() => getDistanceFromBottom(page)).toBeLessThan(2);
  await expect(getRow(page, "200")).toBeInViewport();
});

test("a new Message takes the last place without moving the reader", async ({
  page,
}) => {
  await open(page);
  const composer = page.getByRole("textbox");
  const send = async (text: string) => {
    await composer.fill(text);
    await composer.press("Enter");
  };

  // The second waits its turn, and sends itself while the person reads back.
  await send(
    "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step",
  );
  await send("How do React components work?");
  const queue = page.getByRole("list", { name: "Queued messages" });
  await expect(queue).toBeVisible();
  await leaveTheEnd(page);
  const row = getRow(page, "200");
  const { y } = (await row.boundingBox())!;

  await expect(queue).toBeHidden({ timeout: 40_000 });
  await expect(getRow(page, "203")).toBeAttached();

  expect(Math.abs((await row.boundingBox())!.y - y)).toBeLessThan(2);
});

test("keeps open what the person opened, after they scroll away and back", async ({
  page,
}) => {
  await open(page);
  await leaveTheEnd(page);
  const copy = LOCALES.en;

  // Well away from the end, so that going back there takes it off the page.
  await scrollUpTo(page, getRow(page, "180"));

  for (const { closed, opened } of [
    { closed: copy.toolCall, opened: copy.toolCall },
    { closed: copy.showFull, opened: copy.showLess },
  ]) {
    const holder = getRows(page).filter({
      has: page.getByRole("button", { name: closed }),
    });
    await scrollUpTo(page, holder);
    const position = await holder.first().getAttribute("aria-posinset");
    const row = getRow(page, position!);

    await row.getByRole("button", { name: closed }).first().click();
    const openButton = row.getByRole("button", { name: opened }).first();
    await expect(openButton).toHaveAttribute("aria-expanded", "true");
    // Focus would keep the Message on the page.
    await openButton.blur();

    await page.getByRole("button", { name: "Scroll to bottom" }).click();
    await expect.poll(() => getDistanceFromBottom(page)).toBeLessThan(2);
    await expect(row).toHaveCount(0);
    await leaveTheEnd(page);
    await scrollUpTo(page, row);

    await expect(openButton).toHaveAttribute("aria-expanded", "true");
  }
});

test("keeps the Message that has keyboard focus", async ({ page }) => {
  await open(page);
  await leaveTheEnd(page);
  const edit = { name: LOCALES.en.edit, exact: true };
  const position = await getRows(page)
    .filter({ has: page.getByRole("button", edit) })
    .first()
    .getAttribute("aria-posinset");
  const focused = getRow(page, position!).getByRole("button", edit);
  await focused.focus();

  await expect(async () => {
    await scrollTo(page, 0);
    await expect(getRow(page, "1")).toBeInViewport({ timeout: 500 });
  }).toPass();

  await expect(focused).toBeFocused();
});
