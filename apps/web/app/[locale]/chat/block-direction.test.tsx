// @vitest-environment jsdom
/** Each Block of an Answer reads in the direction most of its words have. */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import { MessageItem } from "@/modules/chat/components/message-item";

import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

const LABELS = {
  en: { composer: "Message", answer: "Answer", copy: "Copy" },
  ar: { composer: "الرسالة", answer: "الإجابة", copy: "نسخ" },
};

type Locale = keyof typeof LABELS;

const ARABIC = "هذه جملة عربية طويلة بما يكفي لأن تحدد اتجاهها وحدها دون غيرها";
const ENGLISH =
  "This is a long enough English sentence to settle its own direction alone";

/** Opens the chat, where every Message is answered with `text`. */
const openChat = async (text: string, locale: Locale = "en") => {
  const server = createChatTestServer({
    chooseAnswer: () => ({
      answer: {
        id: "test-answer",
        language: "en",
        prompt: "Go",
        keywords: ["go"],
        steps: [{ type: "text", text }],
      },
      isExactMatch: true,
    }),
  });
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));
  const user = userEvent.setup();
  const ask = async (question: string) => {
    await user.click(
      screen.getByRole("textbox", { name: LABELS[locale].composer }),
    );
    await user.paste(question);
    await user.keyboard("{Enter}");
    await screen.findByRole(
      "button",
      { name: LABELS[locale].copy },
      { timeout: 10_000 },
    );
  };
  const getAnswer = () =>
    screen.getByRole("article", { name: LABELS[locale].answer });

  return { ask, getAnswer };
};

const readBlocks = (answer: Element) =>
  Array.from(answer.querySelectorAll("[data-markdown-block]"), (block) => [
    block.getAttribute("dir"),
    block.getAttribute("lang"),
  ]);

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("an Answer's Blocks", () => {
  it.each(["en", "ar"] as const)(
    "read right to left when an Arabic paragraph opens with an English term, in the %s UI",
    async (locale) => {
      const { ask, getAnswer } = await openChat(
        "React هو مكتبة لبناء واجهات المستخدم التفاعلية.",
        locale,
      );

      await ask("Go");

      expect(readBlocks(getAnswer())).toEqual([["rtl", "ar"]]);
    },
  );

  it.each(["en", "ar"] as const)(
    "each have their own direction in a mixed Answer, in the %s UI",
    async (locale) => {
      const { ask, getAnswer } = await openChat(
        `${ARABIC}\n\n${ENGLISH}\n\n## ${ARABIC}\n\n- ${ENGLISH}\n- two`,
        locale,
      );

      await ask("Go");

      expect(readBlocks(getAnswer())).toEqual([
        ["rtl", "ar"],
        ["ltr", "en"],
        ["rtl", "ar"],
        ["ltr", "en"],
      ]);
    },
  );

  it("don't take a direction from the Answer, which has none of its own", async () => {
    const { ask, getAnswer } = await openChat(ARABIC, "ar");

    await ask("Go");

    expect(getAnswer().getAttribute("dir")).toBeNull();
  });

  it("give an Arabic paragraph in an English Answer the Arabic typography", async () => {
    const { ask, getAnswer } = await openChat(`${ENGLISH}\n\n${ARABIC}`);

    await ask("Go");
    const [english, arabic] = getAnswer().querySelectorAll(
      "[data-markdown-block]",
    );

    // `rtl:` classes go by the nearest `lang`, which the Block itself carries.
    expect(arabic?.getAttribute("lang")).toBe("ar");
    expect(arabic?.className).toContain("rtl:font-body-md-ar");
    expect(english?.getAttribute("lang")).toBe("en");
  });

  it("start from the direction of the Message they answer", async () => {
    const { ask, getAnswer } = await openChat("١٢٣");

    await ask("ما هي React؟");

    expect(readBlocks(getAnswer())).toEqual([["rtl", "ar"]]);
  });

  it("change direction at most once while streaming, and end as when drawn again", async () => {
    const text = [
      `${ENGLISH}.`,
      `React ${ARABIC} وهذا مثال آخر`,
      `- Tea is good\n- شاي`,
      ARABIC,
      "ok",
    ].join("\n\n");
    const { ask, getAnswer } = await openChat(text);
    // Every change of a Block's `dir`, as the DOM reports it.
    const olds = new Map<Element, (string | null)[]>();
    const observer = new MutationObserver((records) => {
      for (const { target, oldValue } of records) {
        if (
          target instanceof Element &&
          target.matches("[data-markdown-block]")
        ) {
          olds.set(target, [...(olds.get(target) ?? []), oldValue]);
        }
      }
    });

    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["dir"],
      attributeOldValue: true,
    });
    await ask("Go");
    observer.disconnect();
    const blocks = Array.from(
      getAnswer().querySelectorAll("[data-markdown-block]"),
    );
    const { container } = render(<DrawnAgain text={text} />);

    expect(blocks.map((block) => block.getAttribute("dir"))).toEqual(
      Array.from(container.querySelectorAll("[data-markdown-block]"), (block) =>
        block.getAttribute("dir"),
      ),
    );
    for (const block of blocks) {
      const seen = [...(olds.get(block) ?? []), block.getAttribute("dir")];
      const changes = seen.filter((dir, at) => at > 0 && dir !== seen[at - 1]);

      expect(changes.length).toBeLessThanOrEqual(1);
    }
  });
});

/** The same Answer drawn from its saved text, as when a Conversation returns. */
const DrawnAgain = ({ text }: { text: string }) => (
  <MessageItem
    message={{
      id: "saved",
      role: "assistant",
      parts: [{ type: "text", text }],
    }}
    locale="en"
  />
);
