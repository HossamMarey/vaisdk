import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * Where the Conversation came to rest, once a scroll has finished animating.
 * WebKit on Linux moves a turn of the wheel over a few hundred milliseconds, so
 * a place read straight after one is still on its way.
 */
export const getRestingScrollTop = async (page: Page) => {
  let last = Number.NaN;

  await expect
    .poll(
      async () => {
        const previous = last;
        last = await page
          .locator("[data-scroll-area]")
          .evaluate((area) => area.scrollTop);
        return last === previous;
      },
      { intervals: [200] },
    )
    .toBe(true);
  return last;
};
