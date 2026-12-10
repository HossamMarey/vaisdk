/**
 * The chat follows a streaming Answer until the person scrolls away. The long
 * Conversation page is already taller than any screen.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/** Its Scripted answer is long, so there is time to act while it streams. */
const QUESTION = "How do React components work?";
/** Its Scripted answer ends within seconds. */
const SHORT_QUESTION =
  "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step";

const openLongConversation = async (page: Page, locale = "en") => {
  await page.goto(`/${locale}/long-conversation`);
  await page
    .getByRole("button", { name: /Try demo mode|جرّب الوضع التجريبي/ })
    .click();
};

const send = async (page: Page, text: string) => {
  const composer = page.getByRole("textbox");

  await composer.fill(text);
  await composer.press("Enter");
};

/** The element that scrolls the Conversation. */
const getScrollArea = (page: Page) => page.locator("[data-scroll-area]");

const getScrollTop = (page: Page) =>
  getScrollArea(page).evaluate((area) => area.scrollTop);

/** How far the Conversation's scroll area is from its end, in pixels. */
const getDistanceFromBottom = (page: Page) =>
  getScrollArea(page).evaluate(
    (area) => area.scrollHeight - area.clientHeight - area.scrollTop,
  );

/** Where the view came to rest, once a scroll has finished animating. */
const getRestingScrollTop = async (page: Page) => {
  let last = Number.NaN;

  await expect
    .poll(
      async () => {
        const previous = last;
        last = await getScrollTop(page);
        return last === previous;
      },
      { intervals: [200] },
    )
    .toBe(true);
  return last;
};

/** Turns the mouse wheel over the Conversation; up is negative. */
const turnWheel = async (page: Page, deltaY: number) => {
  await getScrollArea(page).hover();
  await page.mouse.wheel(0, deltaY);
};

/** The person is left where they are, however much arrives. */
const expectToStayPut = async (page: Page) => {
  const top = await getRestingScrollTop(page);

  await waitForGrowth(page);
  expect(await getScrollTop(page)).toBe(top);
};

const expectAtBottom = (page: Page) =>
  expect.poll(() => getDistanceFromBottom(page)).toBeLessThan(2);

const getStreamingText = (page: Page) =>
  page.getByRole("article", { name: "Answer" }).last().innerText();

/** Waits until the streaming Answer has grown by this many characters. */
const waitForGrowth = async (page: Page, characters = 200) => {
  const { length } = await getStreamingText(page);

  await expect
    .poll(async () => (await getStreamingText(page)).length, {
      timeout: 30_000,
    })
    .toBeGreaterThan(length + characters);
};

test("follows an Answer as it streams", async ({ page }) => {
  await openLongConversation(page);
  await expectAtBottom(page);

  await send(page, QUESTION);

  await expect(
    page.getByRole("article", { name: "You" }).last(),
  ).toBeInViewport();
  await waitForGrowth(page);
  await expectAtBottom(page);
  await waitForGrowth(page);
  await expectAtBottom(page);
});

test("stops following when the person turns the wheel up", async ({ page }) => {
  await openLongConversation(page);
  await send(page, QUESTION);
  await waitForGrowth(page);

  await turnWheel(page, -600);

  await expect.poll(() => getDistanceFromBottom(page)).toBeGreaterThan(500);
  await expectToStayPut(page);
});

test("resumes with the button, which is shown only while away", async ({
  page,
}) => {
  await openLongConversation(page);
  const button = page.getByRole("button", { name: "Scroll to bottom" });
  await expectAtBottom(page);
  await expect(button).toBeHidden();

  await turnWheel(page, -600);
  await button.click();

  await expectAtBottom(page);
  await expect(button).toBeHidden();
  await send(page, QUESTION);
  await waitForGrowth(page);
  await expectAtBottom(page);
});

for (const { locale, plain, withNews } of [
  { locale: "en", plain: "Scroll to bottom", withNews: "New content" },
  { locale: "ar", plain: "الانتقال إلى الأسفل", withNews: "محتوى جديد" },
]) {
  test(`says there is new content once some arrives, in /${locale}`, async ({
    page,
  }) => {
    await openLongConversation(page, locale);
    const answers = page.getByRole("article", { name: /^(Answer|الإجابة)$/ });
    await expectAtBottom(page);

    // Nothing is arriving yet.
    await turnWheel(page, -600);
    await expect(page.getByRole("button", { name: plain })).toBeVisible();
    await page.getByRole("button", { name: plain }).click();
    await expectAtBottom(page);

    await send(page, QUESTION);
    await expect(answers.last()).toContainText("component", {
      timeout: 30_000,
    });
    await turnWheel(page, -600);

    const button = page.getByRole("button", { name: withNews });
    await expect(button).toBeVisible();
    await button.click();
    await expectAtBottom(page);
    await expect(button).toBeHidden();
  });
}

test("resumes when the person scrolls back to the bottom", async ({ page }) => {
  await openLongConversation(page);
  await send(page, QUESTION);
  await waitForGrowth(page);
  await turnWheel(page, -600);
  await expect.poll(() => getDistanceFromBottom(page)).toBeGreaterThan(500);

  await turnWheel(page, 100_000);

  await expect(
    page.getByRole("button", { name: /Scroll to bottom|New content/ }),
  ).toBeHidden();
  await waitForGrowth(page);
  await expectAtBottom(page);
});

test("takes a person who sends a Message to it", async ({ page }) => {
  await openLongConversation(page);
  await expectAtBottom(page);
  await turnWheel(page, -3000);
  await expect.poll(() => getDistanceFromBottom(page)).toBeGreaterThan(2000);

  await send(page, QUESTION);

  await expect(
    page.getByRole("article", { name: "You" }).last(),
  ).toBeInViewport();
  await waitForGrowth(page);
  await expectAtBottom(page);
});

test("leaves the person in place when a Queued message sends itself", async ({
  page,
}) => {
  await openLongConversation(page);
  const questions = page.getByRole("article", { name: "You" });
  await send(page, SHORT_QUESTION);
  await send(page, QUESTION);
  const queue = page.getByRole("list", { name: "Queued messages" });
  await expect(queue).toBeVisible();

  await turnWheel(page, -600);
  const top = await getRestingScrollTop(page);

  // The first Answer ends, and the Queued message goes.
  await expect(queue).toBeHidden({ timeout: 40_000 });
  await expect(questions.last()).toHaveText(QUESTION);
  await waitForGrowth(page);
  expect(await getScrollTop(page)).toBe(top);
  await expect(page.getByRole("button", { name: "New content" })).toBeVisible();
});

for (const key of ["PageUp", "ArrowUp", "Home", "Shift+Space"]) {
  test(`stops following when the person presses ${key}`, async ({ page }) => {
    await openLongConversation(page);
    await send(page, QUESTION);
    await waitForGrowth(page);

    // Focus in the Conversation, where keys scroll it.
    await getScrollArea(page).evaluate((area) => {
      area.tabIndex = -1;
      area.focus({ preventScroll: true });
    });
    await page.keyboard.press(key);

    await expect.poll(() => getDistanceFromBottom(page)).toBeGreaterThan(24);
    await expectToStayPut(page);
  });
}

test("stops following when the person swipes down", async ({ page }) => {
  await openLongConversation(page);
  await send(page, QUESTION);
  await waitForGrowth(page);

  // Playwright can't swipe in both browsers, so this is a swipe's events, and
  // then the scroll it would have caused.
  await getScrollArea(page).evaluate((area) => {
    const touch = (type: string, clientY: number) => {
      const event = new Event(type, { bubbles: true });
      Object.defineProperty(event, "touches", {
        value: [{ clientX: 100, clientY }],
      });
      area.querySelector("article:last-of-type")!.dispatchEvent(event);
    };
    touch("touchstart", 100);
    touch("touchmove", 160);
    area.scrollTop -= 300;
  });

  await expect.poll(() => getDistanceFromBottom(page)).toBeGreaterThan(200);
  await expectToStayPut(page);
});

test("stops following when the person drags the scrollbar up", async ({
  page,
}) => {
  await openLongConversation(page);
  await send(page, QUESTION);
  await waitForGrowth(page);
  const box = (await getScrollArea(page).boundingBox())!;

  // Headless browsers draw no scrollbar to drag, so this holds the mouse down
  // where it is, and scrolls as the drag would.
  await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
  await page.mouse.down();
  await getScrollArea(page).evaluate((area) => {
    area.scrollTop -= 300;
  });
  await expect(page.getByRole("button", { name: "New content" })).toBeVisible();
  await page.mouse.up();

  await expectToStayPut(page);
});

test("keeps following while the person scrolls inside a code block, a table or a diagram", async ({
  page,
}) => {
  await openLongConversation(page);
  await send(page, QUESTION);
  await waitForGrowth(page);

  // Sideways, as in a wide code block or table. These are off screen, so the
  // events are sent to them directly.
  for (const selector of ["pre", "table"]) {
    const block = page.locator(selector).first();

    await block.dispatchEvent("wheel", { deltaX: -200, deltaY: -20 });
    await block.dispatchEvent("keydown", { key: "ArrowLeft" });
  }
  // Up inside a tall diagram, which scrolls it and not the Conversation.
  const diagram = page.getByRole("figure", { name: "Diagram" }).first();
  await diagram.evaluate((figure) => {
    figure.scrollTop = 100;
  });
  expect(await diagram.evaluate((figure) => figure.scrollTop)).toBe(100);
  await diagram.dispatchEvent("wheel", { deltaY: -50 });

  await waitForGrowth(page);
  await expectAtBottom(page);
});

test("keeps the newest text in view when the composer grows", async ({
  page,
}) => {
  await openLongConversation(page);
  await expectAtBottom(page);
  const area = getScrollArea(page);
  const height = () => area.evaluate((element) => element.clientHeight);
  const before = await height();

  await page.getByRole("textbox").evaluate((box) => {
    (box as HTMLTextAreaElement).rows = 10;
  });

  expect(await height()).toBeLessThan(before - 100);
  await expectAtBottom(page);
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  const how = reducedMotion === "reduce" ? "at once" : "smoothly";

  test(`the button scrolls ${how} when the person's motion setting is ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await openLongConversation(page);
    await expectAtBottom(page);
    await turnWheel(page, -3000);
    await getRestingScrollTop(page);

    // How far there still is to go, the moment it's been pressed.
    const left = await page
      .getByRole("button", { name: "Scroll to bottom" })
      .evaluate((button) => {
        const area = document.querySelector("[data-scroll-area]")!;

        (button as HTMLButtonElement).click();
        return area.scrollHeight - area.clientHeight - area.scrollTop;
      });

    if (reducedMotion === "reduce") {
      expect(left).toBeLessThan(2);
    } else {
      expect(left).toBeGreaterThan(1000);
    }
    await expectAtBottom(page);
  });
}

test("hands focus to the composer when the keyboard presses the button", async ({
  page,
}) => {
  await openLongConversation(page);
  await expectAtBottom(page);
  await turnWheel(page, -600);
  const button = page.getByRole("button", { name: "Scroll to bottom" });

  await button.press("Enter");

  await expect(page.getByRole("textbox")).toBeFocused();
  await expectAtBottom(page);
});
