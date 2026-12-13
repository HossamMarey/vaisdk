// @vitest-environment jsdom
/** The composer's editor gives each line its own direction. */
import { EditorView } from "@tiptap/pm/view";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ComposerCaret } from "../types/composer-caret.interface";
import {
  createComposerEditor,
  type ComposerEditor,
} from "./composer-editor.service";

const ARABIC_LINE =
  "React هو مكتبة لبناء واجهات المستخدم التفاعلية وهي سهلة جدا في التعلم والاستخدام";
const ENGLISH_LINE =
  "This is a long enough English sentence to settle its own direction";

let editors: ComposerEditor[] = [];

const open = (text: string, inheritedDir: "ltr" | "rtl" = "ltr") => {
  const element = document.body.appendChild(document.createElement("div"));
  const editor = createComposerEditor({
    element,
    text,
    selection: { anchor: text.length, head: text.length },
    attributes: {},
    paragraphClass: "",
    getInheritedDir: () => inheritedDir,
    onTextChange: () => {},
    onKeyDown: () => false,
    onTyping: () => {},
    onCaretChange: () => {},
  });

  editors.push(editor);

  return { editor, element };
};

const readLines = (element: Element) =>
  Array.from(element.querySelectorAll(".ProseMirror > p"), (line) => [
    line.getAttribute("dir"),
    line.getAttribute("lang"),
  ]);

afterEach(() => {
  for (const editor of editors) {
    editor.destroy();
  }
  editors = [];
  document.body.innerHTML = "";
});

describe("the composer's editor", () => {
  it("gives each line the direction its first words have, and an empty line the UI locale's", () => {
    const { element } = open(
      `${ENGLISH_LINE}\n\n${ARABIC_LINE}\n${ENGLISH_LINE}\n`,
      "rtl",
    );

    expect(readLines(element)).toEqual([
      ["ltr", "en"],
      ["rtl", "ar"],
      ["rtl", "ar"],
      ["ltr", "en"],
      ["rtl", "ar"],
    ]);
  });

  it("starts the first line in the UI locale's direction", () => {
    const { element } = open("123", "rtl");

    expect(readLines(element)).toEqual([["rtl", "ar"]]);
  });

  it("changes the line being typed at most once", () => {
    const { editor, element } = open("", "ltr");
    const seen: (string | null)[] = [];

    for (let length = 1; length <= ARABIC_LINE.length; length++) {
      editor.setText(ARABIC_LINE.slice(0, length));
      seen.push(readLines(element)[0]?.[0] ?? null);
    }
    const changes = seen.filter((dir, at) => at > 0 && dir !== seen[at - 1]);

    expect(changes).toHaveLength(1);
    expect(seen.at(-1)).toBe("rtl");
  });

  it("shows a short Arabic line right to left while it's being typed", () => {
    const { element } = open("مرحبا بك", "ltr");

    expect(readLines(element)).toEqual([["rtl", "ar"]]);
  });

  it("gives a line the same direction with the cursor on it or not", () => {
    const { element } = open("React is here\nok\nمرحبا\nok", "rtl");

    expect(readLines(element).map(([dir]) => dir)).toEqual([
      "ltr",
      "ltr",
      "rtl",
      "rtl",
    ]);
  });

  it("leaves a line of code left to right", () => {
    const { element } = open(`${ARABIC_LINE}\n\`\`\`\nconst a = 1;\n\`\`\``);

    expect(readLines(element).slice(1)).toEqual([
      ["ltr", "en"],
      ["ltr", "en"],
      ["ltr", "en"],
    ]);
  });
});

/** Opens with the caret after `before`, and records every report of it. */
const openAt = (text: string, before: string) => {
  const element = document.body.appendChild(document.createElement("div"));
  const carets: ComposerCaret[] = [];
  const onTyping = vi.fn();
  const editor = createComposerEditor({
    element,
    text,
    selection: { anchor: before.length, head: before.length },
    attributes: {},
    paragraphClass: "",
    getInheritedDir: () => "ltr",
    onTextChange: () => {},
    onKeyDown: () => false,
    onTyping,
    onCaretChange: (caret) => carets.push(caret),
  });

  editors.push(editor);

  return { editor, element, carets, onTyping };
};

describe("the composer's caret", () => {
  const TEXT = `${ENGLISH_LINE}\n${ARABIC_LINE}`;

  it.each([
    ["an English line", ENGLISH_LINE, "ltr"],
    ["an Arabic line", TEXT, "rtl"],
  ])("goes the way of %s it is on", (_, before, direction) => {
    const { carets } = openAt(TEXT, before);

    expect(carets.at(-1)).toEqual({ direction });
  });

  it("counts the characters a paste puts in, not the one edit", () => {
    const { editor, element, onTyping } = openAt("hi", "hi");
    const paste = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", {
      value: { getData: () => " there, friend" },
    });

    element.querySelector(".ProseMirror")!.dispatchEvent(paste);

    expect(editor.getText()).toBe("hi there, friend");
    expect(onTyping).toHaveBeenCalledExactlyOnceWith(14);
  });

  it("is reported again for a new draft, which isn't typing", () => {
    const { editor, carets, onTyping } = openAt("", "");

    editor.setText(ARABIC_LINE);

    expect(carets.at(-1)).toEqual({ direction: "rtl" });
    expect(onTyping).not.toHaveBeenCalled();
  });

  it("is measured across the draft, from its left", () => {
    // jsdom lays nothing out, so the browser's two measurements are stood in.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(100, 0, 400, 40),
    );
    vi.spyOn(EditorView.prototype, "coordsAtPos").mockReturnValue({
      left: 400,
      right: 400,
      top: 0,
      bottom: 20,
    });

    const { carets } = openAt("Hello", "Hello");

    expect(carets.at(-1)).toEqual({ direction: "ltr", x: 0.75 });
    vi.restoreAllMocks();
  });

  it("stays at the end of the text when everything is selected", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(100, 0, 400, 40),
    );
    // As a browser answers: past the last line is the box's left edge.
    vi.spyOn(EditorView.prototype, "coordsAtPos").mockImplementation(function (
      this: EditorView,
      position,
    ) {
      const left = position < this.state.doc.content.size ? 400 : 100;

      return { left, right: left, top: 0, bottom: 20 };
    });
    const { element, carets } = openAt("مرحبا", "مرحبا");

    element.querySelector(".ProseMirror")!.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "a",
        ctrlKey: true,
        bubbles: true,
      }),
    );

    expect(carets.at(-1)).toEqual({ direction: "rtl", x: 0.75 });
    vi.restoreAllMocks();
  });
});
