/** The composer's editor, in the built app, in a real browser and in Demo mode. */
import { expect, test, type Page } from "@playwright/test";

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    composer: "Message",
    send: "Send",
    typed: ["  Is **this** `exact`?  ", "- first item", "", "the end  "],
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    composer: "الرسالة",
    send: "إرسال",
    typed: ["  هل **هذا** `مطابق` تمامًا؟  ", "- العنصر الأول", "", "النهاية  "],
  },
};

type Copy = (typeof LOCALES)["en"];

const openChat = async (page: Page, locale: string, copy: Copy) => {
  await page.goto(`/${locale}/chat`);
  await page.getByRole("button", { name: copy.tryDemo }).click();

  return page.getByRole("textbox", { name: copy.composer });
};

/** The editor, once it has taken the plain box's place. */
const openEditor = async (page: Page, locale: string, copy: Copy) => {
  const composer = await openChat(page, locale, copy);
  await expect(composer).toHaveAttribute("contenteditable", "true");

  return composer;
};

/** Types lines the way a person does: Shift+Enter between them. */
const typeLines = async (page: Page, lines: string[]) => {
  for (const [index, line] of lines.entries()) {
    if (index > 0) {
      await page.keyboard.press("Shift+Enter");
    }
    await page.keyboard.type(line);
  }
};

/** Does `send`, and gives back the text of the Message it sent. */
const readSentText = async (page: Page, send: () => Promise<unknown>) => {
  const request = page.waitForRequest("**/api/chat");
  await send();
  const { messages } = (await request).postDataJSON() as {
    messages: { parts: { type: string; text?: string }[] }[];
  };

  return messages.at(-1)?.parts.find(({ type }) => type === "text")?.text;
};

for (const [locale, copy] of Object.entries(LOCALES)) {
  test.describe(`the composer in /${locale}/chat`, () => {
    test("is a labelled multiline text box that sends exactly what was typed", async ({
      page,
    }) => {
      const composer = await openEditor(page, locale, copy);
      await expect(composer).toHaveAttribute("aria-multiline", "true");

      await composer.click();
      await typeLines(page, copy.typed);
      const sent = await readSentText(page, () => page.keyboard.press("Enter"));

      expect(sent).toBe(copy.typed.join("\n"));
      await expect(composer).toHaveText("");
    });
  });
}
