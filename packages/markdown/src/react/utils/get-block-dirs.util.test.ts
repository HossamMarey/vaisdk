import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { settleDir, settleLineDir } from "@sahm/shared";
import type * as SharedModule from "@sahm/shared";

import { clearParseCache, getBlockDirs, Markdown } from "../index";
import { parseBlock } from "./parse-block.util";
import type * as ParseBlockModule from "./parse-block.util";

vi.mock("./parse-block.util", async (importOriginal) => {
  const original = await importOriginal<typeof ParseBlockModule>();

  return { parseBlock: vi.fn(original.parseBlock) };
});

vi.mock("@sahm/shared", async (importOriginal) => {
  const original = await importOriginal<typeof SharedModule>();

  return {
    ...original,
    settleDir: vi.fn(original.settleDir),
    settleLineDir: vi.fn(original.settleLineDir),
  };
});

/** Final text: ten or more Arabic words after whatever opens it. */
const ARABIC = "هذه جملة عربية طويلة بما يكفي لأن تحدد اتجاهها وحدها دون غيرها";

const dirsOf = (text: string, inherited: "ltr" | "rtl" = "ltr") =>
  getBlockDirs(text, { inherited });

describe("getBlockDirs", () => {
  beforeEach(() => {
    clearParseCache();
    vi.mocked(parseBlock).mockClear();
  });

  it.each([
    ["plain prose", "مرحبا"],
    ["a heading, after numbers and marks", "## 1. مرحبا"],
    ["a table", "| 1 | مرحبا |\n| - | - |"],
    ["a quote", "> مرحبا"],
    ["after a code block", "```js\nconst a = 1;\n```\n\nمرحبا"],
    ["after indented code", "    const a = 1;\n\nمرحبا"],
    ["after inline code", "`npm install` `npm run build` `pnpm dev` مرحبا"],
    [
      "after addresses",
      "[https://a.test](https://a.test) <https://b.test> https://c.test مرحبا",
    ],
    ["after inline math, which is an LTR island", "$x = 1$ $y = 2$ مرحبا"],
    ["after display math", "$$\nx y z\n$$\n\nمرحبا"],
  ])("reads the Arabic of %s", (_, text) => {
    expect(dirsOf(text).at(-1)).toBe("rtl");
  });

  it("gives each Block its own direction", () => {
    expect(dirsOf(`${ARABIC}\n\nA short English line.\n\n${ARABIC}`)).toEqual([
      "rtl",
      "ltr",
      "rtl",
    ]);
  });

  it("reads an Arabic Block that opens with an English term as Arabic", () => {
    expect(dirsOf("React هو مكتبة لبناء واجهات المستخدم")).toEqual(["rtl"]);
  });

  it("counts a link's words, but not its address", () => {
    expect(dirsOf("[مكتبة لبناء الواجهات](https://react.dev) هي أداة")).toEqual(
      ["rtl"],
    );
  });

  it("keeps the direction before a Block that has no letters", () => {
    expect(dirsOf("١٢٣٤", "rtl")).toEqual(["rtl"]);
    expect(dirsOf("---\n\n١٢٣٤", "ltr")).toEqual(["ltr", "ltr"]);
    expect(dirsOf(`${ARABIC}\n\n١٢٣٤`)).toEqual(["rtl", "rtl"]);
  });

  it("starts from the direction it's given", () => {
    expect(dirsOf("Ok.", "rtl")).toEqual(["ltr"]);
    expect(dirsOf("```js\nok\n```", "rtl")).toEqual(["rtl"]);
  });

  it("keeps the direction before a Live block with too few words", () => {
    const options = { inherited: "ltr", isStreaming: true } as const;
    const before = `${ARABIC}\n\n`;

    expect(getBlockDirs(`${before}React is`, options)).toEqual(["rtl", "rtl"]);
    expect(getBlockDirs(`${before}React is a library for`, options)).toEqual([
      "rtl",
      "rtl",
    ]);
    expect(
      getBlockDirs(
        `${before}React is a library for building user interfaces with components `,
        options,
      ),
    ).toEqual(["rtl", "ltr"]);
  });

  it("parses only the Block still growing as an Answer streams", () => {
    // No prose until the end, so every Block gets read.
    const code = "```py\nfirst = 1\n```\n\n```py\nsecond = 2\n```\n\n";
    const options = { inherited: "ltr", isStreaming: true } as const;
    getBlockDirs(`${code}12`, options);
    vi.mocked(parseBlock).mockClear();

    getBlockDirs(`${code}123`, options);
    getBlockDirs(`${code}1234`, options);

    expect(vi.mocked(parseBlock).mock.calls).toEqual([
      ["123", false],
      ["1234", false],
    ]);
  });

  it("works out a Final block's direction once, however often it's asked", () => {
    const options = { inherited: "ltr", isStreaming: true } as const;
    const before = `${ARABIC}\n\nWords in English\n\n`;
    getBlockDirs(`${before}12`, options);
    vi.mocked(settleDir).mockClear();

    getBlockDirs(`${before}123`, options);
    expect(getBlockDirs(`${before}1234`, options)).toEqual([
      "rtl",
      "ltr",
      "ltr",
    ]);

    // Only the Live block's, each time.
    expect(
      vi.mocked(settleDir).mock.calls.map(([text]) => text.trim()),
    ).toEqual(["123", "1234"]);
  });

  it("works it out again for another direction before the Block", () => {
    expect(dirsOf("١٢٣٤", "ltr")).toEqual(["ltr"]);
    expect(dirsOf("١٢٣٤", "rtl")).toEqual(["rtl"]);
  });

  it("works out a typed Message's direction once too", () => {
    const options = { inherited: "ltr", shouldKeepLineBreaks: true } as const;
    getBlockDirs("مرحبا\nok", options);
    vi.mocked(settleLineDir).mockClear();

    expect(getBlockDirs("مرحبا\nok", options)).toEqual(["rtl"]);
    expect(settleLineDir).not.toHaveBeenCalled();
  });

  it.each([
    ["an Answer", false],
    ["a Message with its line breaks kept", true],
  ])(
    "parses %s of one Block once on first display",
    (_, shouldKeepLineBreaks) => {
      const text = "One line\nand another.";

      // As a Message is drawn: its direction first, then its Markdown.
      getBlockDirs(text, { inherited: "ltr", shouldKeepLineBreaks });
      renderToString(createElement(Markdown, { text, shouldKeepLineBreaks }));

      expect(parseBlock).toHaveBeenCalledTimes(1);
    },
  );

  it("goes by the lines of a Message the person typed, as the composer does", () => {
    const options = { inherited: "rtl", shouldKeepLineBreaks: true } as const;

    // One word isn't enough to leave the direction before it.
    expect(getBlockDirs("Hello", options)).toEqual(["rtl"]);
    // The first line decides the Block, and the last one what follows it.
    expect(
      getBlockDirs("Hello to you\nمرحبا\n\nok", {
        ...options,
        inherited: "ltr",
      }),
    ).toEqual(["ltr", "rtl"]);
  });
});
