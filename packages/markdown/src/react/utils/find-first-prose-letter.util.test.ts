import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { clearParseCache, findFirstProseLetter, Markdown } from "../index";
import { parseBlock } from "./parse-block.util";
import type * as ParseBlockModule from "./parse-block.util";

vi.mock("./parse-block.util", async (importOriginal) => {
  const original = await importOriginal<typeof ParseBlockModule>();

  return { parseBlock: vi.fn(original.parseBlock) };
});

describe("findFirstProseLetter", () => {
  beforeEach(() => {
    clearParseCache();
    vi.mocked(parseBlock).mockClear();
  });

  it.each([
    ["plain prose", "مرحبا"],
    ["a heading, after numbers and marks", "## 1. مرحبا"],
    ["a table", "| 1 | مرحبا |\n| - | - |"],
    ["after a code block", "```js\nconst a = 1;\n```\n\nمرحبا"],
    ["after a code block with no blank line", "~~~\ncode\n~~~\nمرحبا"],
    ["after indented code", "    const a = 1;\n\nمرحبا"],
    ["after code in a list", "- ```\n  code\n  ```\n- مرحبا"],
    ["after inline code", "`npm install` مرحبا"],
    ["after a link, which is isolated", "[the docs](https://a.test) مرحبا"],
    ["after a bare address", "https://a.test مرحبا"],
    ["after an image, which is a link", "![logo](https://a.test/l.png) مرحبا"],
    ["after inline math, which is an LTR island", "$x = 1$ مرحبا"],
    ["after display math", "$$\nx = 1\n$$\n\nمرحبا"],
    ["after display math in a sentence", "$$x = 1$$ مرحبا"],
    ["after broken math, which shows as code", "$\\nope$ مرحبا"],
  ])("finds the first letter of %s", (_, text) => {
    expect(findFirstProseLetter(text)).toBe("م");
  });

  it.each([
    ["a link that isn't clickable", "[docs](/a) مرحبا", "d"],
    ["raw HTML, which shows as text", "<br> مرحبا", "b"],
  ])("counts %s as prose", (_, text, letter) => {
    expect(findFirstProseLetter(text)).toBe(letter);
  });

  it.each([
    "",
    "123 !?",
    "`code` 123",
    "```js\nconst a = 1;",
    "<https://a.test>",
  ])("finds none in %j", (text) => {
    expect(findFirstProseLetter(text)).toBeUndefined();
  });

  it("parses only the Block still growing as an Answer streams", () => {
    // No prose until the end, so every Block gets read.
    const code = "```py\nfirst = 1\n```\n\n```py\nsecond = 2\n```\n\n";
    const streaming = { isStreaming: true };
    findFirstProseLetter(`${code}12`, streaming);
    vi.mocked(parseBlock).mockClear();

    findFirstProseLetter(`${code}123`, streaming);
    findFirstProseLetter(`${code}1234`, streaming);

    expect(vi.mocked(parseBlock).mock.calls).toEqual([
      ["123", false],
      ["1234", false],
    ]);
  });

  it.each([
    ["an Answer", false],
    ["a Message with its line breaks kept", true],
  ])(
    "parses %s of one Block once on first display",
    (_, shouldKeepLineBreaks) => {
      const text = "One line\nand another.";
      const options = { shouldKeepLineBreaks };

      // As a Message is drawn: its language first, then its Markdown.
      findFirstProseLetter(text, options);
      renderToString(createElement(Markdown, { text, ...options }));

      expect(parseBlock).toHaveBeenCalledTimes(1);
    },
  );

  it("never keeps the Live block", () => {
    findFirstProseLetter("Still growing", { isStreaming: true });
    findFirstProseLetter("Still growing", { isStreaming: true });

    expect(parseBlock).toHaveBeenCalledTimes(2);
  });
});
