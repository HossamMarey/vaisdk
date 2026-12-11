/**
 * The chat follows a streaming Answer until the person scrolls away. Each test
 * starts on a Conversation already taller than the screen.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/** A short window, so a Conversation soon outgrows it. */
test.use({ viewport: { width: 1280, height: 600 } });
// Each test waits for one Scripted answer, and then streams another.
test.describe.configure({ timeout: 90_000 });

/** Its Scripted answer has a tall diagram and a code block. */
const OPENING_QUESTION =
  "Draw a flowchart of how an LLM answer streams from server to browser";
/** Its Scripted answer is long, so there is time to act while it streams. */
const QUESTION = "How do React components work?";
/** Its Scripted answer has a table, and ends within seconds. */
const SHORT_QUESTION =
  "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step";

const getAnswers = (page: Page) =>
  page.getByRole("article", { name: /^(Answer|الإجابة)$/ });

const send = async (page: Page, text: string) => {
  const composer = page.getByRole("textbox");

  await composer.fill(text);
  await composer.press("Enter");
};

/** Sends a Message, and waits for its Answer to start arriving. */
const ask = async (page: Page, text: string) => {
  const count = await getAnswers(page).count();

  await send(page, text);
  await expect(getAnswers(page)).toHaveCount(count + 1);
};

/** Waits until no Answer is streaming. */
const waitForTheEnd = (page: Page) =>
  expect(
    page.getByRole("button", { name: /^(Regenerate|إعادة التوليد)$/ }),
  ).toBeVisible({ timeout: 40_000 });

const openTallConversation = async (page: Page, locale = "en") => {
  await page.goto(`/${locale}/chat`);
  await page
    .getByRole("button", { name: /Try demo mode|جرّب الوضع التجريبي/ })
    .click();
  await ask(page, OPENING_QUESTION);
  await waitForTheEnd(page);
  // The diagram is drawn after its text has arrived, and is the tall part.
  await expect(page.getByRole("figure", { name: /Diagram|مخطط/ })).toBeVisible({
    timeout: 20_000,
  });
  await expectAtBottom(page);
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

const getStreamingText = (page: Page) => getAnswers(page).last().innerText();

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
  await openTallConversation(page);

  await ask(page, QUESTION);

  await expect(
    page.getByRole("article", { name: "You" }).last(),
  ).toBeInViewport();
  await waitForGrowth(page);
  await expectAtBottom(page);
  await waitForGrowth(page);
  await expectAtBottom(page);
});

test("stops following when the person turns the wheel up", async ({ page }) => {
  await openTallConversation(page);
  await ask(page, QUESTION);
  await waitForGrowth(page);

  await turnWheel(page, -600);

  await expect.poll(() => getDistanceFromBottom(page)).toBeGreaterThan(500);
  await expectToStayPut(page);
});

test("resumes with the button, which is shown only while away", async ({
  page,
}) => {
  await openTallConversation(page);
  const button = page.getByRole("button", { name: "Scroll to bottom" });
  await expect(button).toBeHidden();

  await turnWheel(page, -600);
  await button.click();

  await expectAtBottom(page);
  await expect(button).toBeHidden();
  await ask(page, QUESTION);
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
    await openTallConversation(page, locale);

    // Nothing is arriving yet.
    await turnWheel(page, -600);
    await expect(page.getByRole("button", { name: plain })).toBeVisible();
    await page.getByRole("button", { name: plain }).click();
    await expectAtBottom(page);

    await ask(page, QUESTION);
    await expect(getAnswers(page).last()).toContainText("component", {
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
  await openTallConversation(page);
  await ask(page, QUESTION);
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
  await openTallConversation(page);
  // One flick all the way to the top.
  await turnWheel(page, -100_000);
  await expect.poll(() => getDistanceFromBottom(page)).toBeGreaterThan(500);
  await expect(
    page.getByRole("button", { name: "Scroll to bottom" }),
  ).toBeVisible();

  await ask(page, QUESTION);

  await expect(
    page.getByRole("article", { name: "You" }).last(),
  ).toBeInViewport();
  await waitForGrowth(page);
  await expectAtBottom(page);
});

test("takes a person who sends an edited Message to it", async ({ page }) => {
  await openTallConversation(page);
  await turnWheel(page, -100_000);
  await page.getByRole("button", { name: "Edit", exact: true }).click();

  await send(page, QUESTION);

  await expect(page.getByRole("article", { name: "You" })).toHaveText(QUESTION);
  // The new Answer outgrows the screen, and is followed.
  await expect
    .poll(
      () =>
        getScrollArea(page).evaluate(
          (area) => area.scrollHeight - area.clientHeight,
        ),
      { timeout: 30_000 },
    )
    .toBeGreaterThan(200);
  await expectAtBottom(page);
});

test("leaves the person in place when a Queued message sends itself", async ({
  page,
}) => {
  await openTallConversation(page);
  const questions = page.getByRole("article", { name: "You" });
  await ask(page, SHORT_QUESTION);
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
    await openTallConversation(page);
    await ask(page, QUESTION);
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
  await openTallConversation(page);
  await ask(page, QUESTION);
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
  await openTallConversation(page);
  await ask(page, QUESTION);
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
  test.slow();
  await openTallConversation(page);
  await ask(page, SHORT_QUESTION);
  await waitForTheEnd(page);
  await ask(page, QUESTION);
  await waitForGrowth(page);

  // Sideways, as in a wide code block or table. These may be off screen, so
  // the events are sent to them directly.
  for (const selector of ["pre", "table"]) {
    const block = page.locator(selector).first();

    await block.dispatchEvent("wheel", { deltaX: -200, deltaY: -20 });
    await block.dispatchEvent("keydown", { key: "ArrowLeft" });
  }
  // Up inside the tall diagram, which scrolls it and not the Conversation.
  const diagram = page.getByRole("figure", { name: "Diagram" });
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
  await openTallConversation(page);
  const area = getScrollArea(page);
  const height = () => area.evaluate((element) => element.clientHeight);
  const before = await height();
  // The editor, once it has taken the plain box's place.
  const composer = page.getByRole("textbox");
  await expect(composer).toHaveAttribute("contenteditable", "true");

  await composer.focus();
  for (let line = 0; line < 8; line++) {
    await page.keyboard.press("Shift+Enter");
  }

  await expect.poll(height).toBeLessThan(before - 80);
  await expectAtBottom(page);
});

test("keeps the reader's place when they open a folded Message", async ({
  page,
}) => {
  await openTallConversation(page);
  const lines = Array.from({ length: 24 }, (_, line) => `Line ${line + 1}`);
  await send(page, lines.join("\n"));
  const message = page.getByRole("article", { name: "You" }).last();
  const showFull = message.getByRole("button", { name: "Show full message" });
  await expect(showFull).toBeVisible();
  // Nothing else may move the Conversation while its place is measured.
  await page.getByRole("button", { name: "Stop" }).click();
  await waitForTheEnd(page);
  await expectAtBottom(page);
  const top = (await message.boundingBox())!.y;

  await showFull.click();

  await expect(
    message.getByRole("button", { name: "Show less" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Scroll to bottom" }),
  ).toBeVisible();
  expect(Math.abs((await message.boundingBox())!.y - top)).toBeLessThan(2);
});

test("goes on following when a fold closes with the view still at the bottom", async ({
  page,
}) => {
  // Tall enough to show the end of an opened Message from the bottom.
  await page.setViewportSize({ width: 1280, height: 900 });
  await openTallConversation(page);
  const lines = Array.from({ length: 16 }, (_, line) => `Line ${line + 1}`);
  await send(page, [QUESTION, ...lines].join("\n"));
  const message = page.getByRole("article", { name: "You" }).last();
  const showFull = message.getByRole("button", { name: "Show full message" });
  await expect(showFull).toBeVisible();
  await page.getByRole("button", { name: "Stop" }).click();
  await waitForTheEnd(page);
  await showFull.click();
  await page.getByRole("button", { name: "Scroll to bottom" }).click();
  await expectAtBottom(page);
  const showLess = message.getByRole("button", { name: "Show less" });
  await expect(showLess).toBeInViewport({ ratio: 1 });

  await showLess.click();
  await expect(showFull).toBeVisible();

  // An Answer that arrives now is followed.
  await expectAtBottom(page);
  await page.getByRole("button", { name: "Regenerate" }).click();
  await expect(getAnswers(page).last()).toContainText("component", {
    timeout: 30_000,
  });
  await waitForGrowth(page, 600);
  await expectAtBottom(page);
  await expect(
    page.getByRole("button", { name: /Scroll to bottom|New content/ }),
  ).toBeHidden();
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  const how = reducedMotion === "reduce" ? "at once" : "smoothly";

  test(`the button scrolls ${how} when the person's motion setting is ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await openTallConversation(page);
    await turnWheel(page, -100_000);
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
      expect(left).toBeGreaterThan(500);
    }
    await expectAtBottom(page);
  });
}

test("hands focus to the composer when the keyboard presses the button", async ({
  page,
}) => {
  await openTallConversation(page);
  await turnWheel(page, -600);
  const button = page.getByRole("button", { name: "Scroll to bottom" });

  await button.press("Enter");

  await expect(page.getByRole("textbox")).toBeFocused();
  await expectAtBottom(page);
});
