/** Editing a sent Message with the real editor, in the built app. */
import { expect, test } from "@playwright/test";

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    composer: "Message",
    you: "You",
    stop: "Stop",
    edit: "Edit",
    editing: "Editing message",
    cancel: "Cancel",
    first: "my first question",
    draft: "a draft for later",
    better: "my better question",
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    composer: "الرسالة",
    you: "أنت",
    stop: "إيقاف",
    edit: "تعديل",
    editing: "تعديل رسالة مُرسَلة",
    cancel: "إلغاء",
    first: "سؤالي الأول",
    draft: "مسودة لوقت لاحق",
    better: "سؤالي الأفضل",
  },
};

for (const [locale, copy] of Object.entries(LOCALES)) {
  test(`edits a sent Message and gives the draft back, in ${locale}`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/chat`);
    await page.getByRole("button", { name: copy.tryDemo }).click();
    const composer = page.getByRole("textbox", { name: copy.composer });
    await expect(composer).toHaveAttribute("contenteditable", "true");
    const messages = page.getByRole("article", { name: copy.you });
    const edit = page.getByRole("button", { name: copy.edit, exact: true });

    await composer.fill(copy.first);
    await composer.press("Enter");
    await page.getByRole("button", { name: copy.stop }).click();
    await composer.fill(copy.draft);

    await edit.click();

    await expect(composer).toHaveText(copy.first);
    await expect(composer).toBeFocused();
    await expect(page.getByText(copy.editing)).toBeVisible();

    // Cancel is where Stop was, which ignores clicks for half a second.
    await expect(async () => {
      await page.getByRole("button", { name: copy.cancel }).click();
      await expect(composer).toHaveText(copy.draft, { timeout: 200 });
    }).toPass();
    await expect(messages).toHaveText([copy.first]);

    await edit.click();
    // The cursor is at the end, so typing adds to the Message.
    await composer.press("!");
    await expect(composer).toHaveText(`${copy.first}!`);
    await composer.fill(copy.better);
    await composer.press("Enter");

    await expect(messages).toHaveText([copy.better]);
    await expect(composer).toHaveText(copy.draft);
  });
}
