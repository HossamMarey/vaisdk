// @vitest-environment jsdom
/** Reasoning takes the direction most of each line's words have. */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { LocaleProvider } from "@/common/components/providers/locale-provider";

import { createMessageFoldStore } from "../store/message-fold-store";
import { OpenDetailsContext } from "../store/open-details-context";
import { ReasoningBlock } from "./reasoning-block";

const ARABIC_LINE =
  "React هو مكتبة لبناء واجهات المستخدم التفاعلية وهي سهلة جدا في التعلم والاستخدام";
const ENGLISH_LINE =
  "This is a long enough English sentence to settle its own direction";

const readDirs = (lines: Iterable<Element>) =>
  Array.from(lines, (line) => [
    line.getAttribute("dir"),
    line.getAttribute("lang"),
  ]);

afterEach(cleanup);

describe("Reasoning", () => {
  it("follows the same rule, and doesn't flip while it streams", async () => {
    const thought = `${ARABIC_LINE}\n\n${ENGLISH_LINE}`;
    const words = thought.split(" ");
    const store = createMessageFoldStore();
    const show = (text: string, isThinking: boolean) => (
      <LocaleProvider locale="en">
        <OpenDetailsContext.Provider value={store}>
          <ReasoningBlock
            id="reasoning"
            text={text}
            locale="en"
            label="Reasoning"
            isThinking={isThinking}
          />
        </OpenDetailsContext.Provider>
      </LocaleProvider>
    );
    const { rerender } = render(show(words[0] ?? "", true));

    await userEvent.setup().click(screen.getByRole("button"));
    const seen = [document.querySelector("[data-line]")?.getAttribute("dir")];

    for (let count = 2; count <= words.length; count++) {
      rerender(show(words.slice(0, count).join(" "), true));
      seen.push(document.querySelector("[data-line]")?.getAttribute("dir"));
    }
    const changes = seen.filter((dir, at) => at > 0 && dir !== seen[at - 1]);

    expect(changes).toHaveLength(1);
    rerender(show(thought, false));
    // The blank line between the two paragraphs follows the UI locale.
    expect(readDirs(document.querySelectorAll("[data-line]"))).toEqual([
      ["rtl", "ar"],
      ["ltr", "en"],
      ["ltr", "en"],
    ]);
  });
});
