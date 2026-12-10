/** Up and Down through earlier Messages, with the real editor in the built app. */
import { expect, test } from "@playwright/test";

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    composer: "Message",
    stop: "Stop",
    older: "my older question",
    first: "first line",
    second: "second line",
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    composer: "الرسالة",
    stop: "إيقاف",
    older: "سؤالي الأقدم",
    first: "السطر الأول",
    second: "السطر الثاني",
  },
};

for (const [locale, copy] of Object.entries(LOCALES)) {
  test(`brings back earlier Messages until one is changed, in ${locale}`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/chat`);
    await page.getByRole("button", { name: copy.tryDemo }).click();
    const composer = page.getByRole("textbox", { name: copy.composer });
    await expect(composer).toHaveAttribute("contenteditable", "true");
    const lines = composer.locator("p");
    const stop = page.getByRole("button", { name: copy.stop });

    await composer.fill(copy.older);
    await composer.press("Enter");
    await stop.click();
    await composer.fill(copy.first);
    await composer.press("Shift+Enter");
    await page.keyboard.type(copy.second);
    await composer.press("Enter");
    await stop.click();

    await composer.press("ArrowUp");
    await expect(lines).toHaveText([copy.first, copy.second]);
    // Still unchanged, so Up goes further back from its last line.
    await composer.press("ArrowUp");
    await expect(lines).toHaveText([copy.older]);
    await composer.press("ArrowDown");
    await expect(lines).toHaveText([copy.first, copy.second]);
    await composer.press("ArrowDown");
    await expect(composer).toHaveText("");

    await composer.press("ArrowUp");
    // The cursor is at the end, so typing adds to the Message.
    await page.keyboard.type("!");
    await expect(lines).toHaveText([copy.first, `${copy.second}!`]);
    // Changed, so Up now moves the cursor to the line above.
    await composer.press("ArrowUp");
    await page.keyboard.type("?");
    await expect(lines.first()).toContainText("?");
    await expect(lines.last()).toHaveText(`${copy.second}!`);
  });
}
