import { describe, expect, it } from "vitest";

import { LONG_ANSWER, SCRIPTED_ANSWERS } from "@sahm/shared/demo";

import { splitBlocks } from "../index";

const sources = (text: string) => splitBlocks(text).map(({ source }) => source);

/** Every kind of Block, each as it's written with the blank line after it. */
const KINDS: [string, string][] = [
  ["paragraph", "Two lines of\none paragraph.\n\n"],
  ["heading", "## A heading\n\n"],
  ["underlined heading", "A heading\n===\n\n"],
  ["list", "- one\n- two\n  - nested\n\n"],
  ["list with blank lines", "1. one\n\n2. two\n\n   more of two\n\n"],
  ["task list", "- [x] done\n- [ ] to do\n\n"],
  ["quote", "> quoted\n>\n> still quoted\n\n"],
  ["code fence", "```ts\nconst a = 1;\n\n\nconst b = 2;\n```\n\n"],
  ["tilde fence", "~~~\n# not a heading\n\n~~~\n\n"],
  ["indented code", "    const a = 1;\n\n    const b = 2;\n\n"],
  ["math block", "$$\nx = 1\n\ny = 2\n$$\n\n"],
  ["table", "| a | b |\n| - | - |\n| 1 | 2 |\n\n"],
  ["divider", "---\n\n"],
  ["raw HTML", "<div>\nhello\n</div>\n\n"],
  ["reference definition", "[docs]: https://example.com\n\n"],
];

describe("splitBlocks", () => {
  it("gives each paragraph its own Block, keyed by its place", () => {
    expect(splitBlocks("First.\n\nSecond.")).toEqual([
      { key: 0, source: "First.\n\n" },
      { key: 1, source: "Second." },
    ]);
  });

  it("finds no Block in empty text", () => {
    expect(splitBlocks("")).toEqual([]);
  });

  it.each(KINDS)("keeps a %s whole, between its neighbours", (_, kind) => {
    expect(sources(`Before.\n\n${kind}After.`)).toEqual([
      "Before.\n\n",
      kind,
      "After.",
    ]);
  });

  it.each([
    ["a heading", "# Title\n"],
    ["a code fence", "```\ncode\n```\n"],
    ["a math block", "$$\nx\n$$\n"],
  ])("needs no blank line before or after %s", (_, kind) => {
    expect(sources(`Before.\n${kind}After.`)).toEqual([
      "Before.\n",
      kind,
      "After.",
    ]);
  });

  it.each([
    ["code fence", "```ts\nconst a = 1;\n\nconst b"],
    ["math block", "$$\nx = 1\n\ny ="],
  ])("keeps an unclosed %s as one Block", (_, open) => {
    expect(sources(`Before.\n\n${open}`)).toEqual(["Before.\n\n", open]);
  });

  it.each(["$$x = 1$$ is display math on one line.", "It costs $$ or $$$."])(
    "doesn't open a math block for %j",
    (line) => {
      expect(sources(`${line}\n\nAfter.`)).toEqual([`${line}\n\n`, "After."]);
    },
  );

  it.each([
    "\n\nBlank lines first.",
    "\n\n",
    "Windows\r\nline ends.\r\n\r\n- a\r\n- b\r\n\r\nEnd.\r\n",
    "\tindented with a tab\n\n- a\n\titem\n",
    "[a]: https://a.test\n[a]: https://b.test\n\nTwice defined.",
    "Text\n[a]: https://a.test\nmore",
  ])("gives the text back exactly when joined: %j", (text) => {
    expect(sources(text).join("")).toBe(text);
  });

  it("keeps a reference defined twice as two Blocks", () => {
    expect(
      sources("[a]: https://a.test\n\n[a]: https://b.test\n\nAfter."),
    ).toEqual(["[a]: https://a.test\n\n", "[a]: https://b.test\n\n", "After."]);
  });

  it("splits Windows line ends where they fall", () => {
    expect(sources("One.\r\n\r\nTwo.")).toEqual(["One.\r\n\r\n", "Two."]);
  });

  it.each([...SCRIPTED_ANSWERS, LONG_ANSWER])(
    "gives back $id exactly, cut at every character",
    ({ steps }) => {
      const text = steps
        .map((step) => (step.type === "text" ? step.text : ""))
        .join("");

      for (let end = 0; end <= text.length; end += 1) {
        const cut = text.slice(0, end);

        expect(sources(cut).join("")).toBe(cut);
      }
    },
    30_000,
  );

  it("keeps the earlier Blocks and their keys as the text grows", () => {
    const text = KINDS.map(([, kind]) => kind).join("Between.\n\n");
    const whole = splitBlocks(text);

    for (const { key } of whole.slice(1)) {
      const upToHere = whole
        .slice(0, key + 1)
        .map(({ source }) => source)
        .join("");

      expect(splitBlocks(upToHere).slice(0, key)).toEqual(whole.slice(0, key));
    }
  });
});
