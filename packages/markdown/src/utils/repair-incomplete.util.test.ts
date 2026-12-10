import { describe, expect, it } from "vitest";

import {
  LONG_ANSWER,
  SCRIPTED_ANSWERS,
  type ScriptedAnswer,
} from "@sahm/shared/demo";

import { repairIncomplete, splitBlocks } from "../index";

const readText = ({ steps }: ScriptedAnswer) =>
  steps.map((step) => (step.type === "text" ? step.text : "")).join("\n\n");

/** What has arrived of a Block, and what Repair shows in its place. */
type Case = [written: string, shown: string];

const EMPHASIS: Case[] = [
  ["Some **bold wor", "Some **bold wor**"],
  ["Some *italic wor", "Some *italic wor*"],
  ["Some ~~old wor", "Some ~~old wor~~"],
  ["Some __bold wor", "Some __bold wor__"],
  ["Some _italic wor", "Some _italic wor_"],
  ["Some ***both", "Some ***both***"],
  // Half of the closing marker has arrived.
  ["Some **bold*", "Some **bold**"],
  ["Some ~~old~", "Some ~~old~~"],
  ["Some __bold_", "Some __bold__"],
  // One inside another, closed from the inside out.
  ["**bold and *both", "**bold and *both***"],
  ["*italic and **both", "*italic and **both***"],
  ["~~old and **bold", "~~old and **bold**~~"],
  ["**done** and **not", "**done** and **not**"],
  ["Over **two\nlines", "Over **two\nlines**"],
  // Nothing follows yet, so there is nothing to format.
  ["Some **", "Some"],
  ["Some *", "Some"],
  ["Some ~~", "Some"],
  ["Some _", "Some"],
  ["Some ***", "Some"],
  ["Some **_", "Some"],
  ["Some **bold *", "Some **bold**"],
  ["**", ""],
];

const INLINE_CODE: Case[] = [
  ["Call `reverse(", "Call `reverse(`"],
  ["Call `a * b **", "Call `a * b **`"],
  ["Call ``a ` b", "Call ``a ` b``"],
  // Half of the closing marker has arrived.
  ["Call ``a`", "Call ``a``"],
  ["**Call `this", "**Call `this`**"],
  ["Call `", "Call"],
  ["Call ``", "Call"],
  ["Call **`", "Call"],
  // A backslash would swallow the closing marker.
  ["**a path\\", "**a path**"],
];

const LINKS: Case[] = [
  ["See [the docs](https://exa", "See the docs"],
  ["See [the docs](", "See the docs"],
  ['See [the docs](https://a.test "Tit', "See the docs"],
  ["See [wiki](https://a.test/Foo_(bar)", "See wiki"],
  ["See [the do", "See the do"],
  ["See [", "See"],
  [
    "See [the docs](https://a.test) and [mo",
    "See [the docs](https://a.test) and mo",
  ],
  ["See ![A cha", "See A cha"],
  ["See ![A chart](https://a.te", "See A chart"],
  ["[**bold**](https://exa", "**bold**"],
  ["[**bo", "**bo**"],
  ["**See [the docs](https://exa", "**See the docs**"],
  ["See [`use`](https://exa", "See `use`"],
  ["See [`us", "See `us`"],
];

const CITATIONS: Case[] = [
  // Its number mustn't show as a word before it becomes a chip.
  ["A claim [1", "A claim"],
  ["A claim [12", "A claim"],
  ["A claim [1][2", "A claim [1]"],
  ["**A claim [1", "**A claim**"],
  // More than a number follows, so it reads as a link being written.
  ["See [2026 repo", "See 2026 repo"],
];

const CODE_FENCES: Case[] = [
  ["```ts\nconst a = 1;", "```ts\nconst a = 1;\n```"],
  ["```ts", "```ts\n```"],
  ["```", "```\n```"],
  ["~~~\ncode", "~~~\ncode\n~~~"],
  ["````md\n```\ncode", "````md\n```\ncode\n````"],
  ["Run this:\n```\ncode\n\nmore", "Run this:\n```\ncode\n\nmore\n```"],
  // Markers in code are code.
  ["```py\n2 ** 3 * `[x](", "```py\n2 ** 3 * `[x](\n```"],
  ["```md\n| a | b", "```md\n| a | b\n```"],
  // Half of the closing fence has arrived.
  ["```\ncode\n`", "```\ncode\n```"],
  ["```\ncode\n``", "```\ncode\n```"],
  ["~~~~\ncode\n~~~", "~~~~\ncode\n~~~~"],
  // Half of the opening fence has.
  ["``", ""],
  ["~~", ""],
];

const MATH: Case[] = [
  // A math block is shown as written: every character in it is escaped.
  ["$$", "\\$\\$"],
  ["$$x = 1", "\\$\\$x \\= 1"],
  ["$$\n\\frac{a_1}{2", "\\$\\$\n\\\\frac\\{a\\_1\\}\\{2"],
  ["$$\nx\n$", "\\$\\$\nx\n\\$"],
  // So is one written as a fence.
  ["```math\nx = 1", "\\`\\`\\`math\nx \\= 1"],
  // Math in a sentence is plain text already, so its markers are left in it.
  ["Take $x^*", "Take $x^*"],
  ["Take $f(x) = [a](", "Take $f(x) = [a]("],
  ["Take $$x **", "Take $$x **"],
  ["**Take $x_{1", "**Take $x_{1**"],
  // A price isn't math, so what follows it is still repaired.
  ["It costs $5 and **mu", "It costs $5 and **mu**"],
  ["It costs $1,000.50, or **mu", "It costs $1,000.50, or **mu**"],
  ["It costs $5k and **mu", "It costs $5k and **mu**"],
  ["Pay $ or **mu", "Pay $ or **mu**"],
  // Nor are markers inside finished math anything to repair.
  ["Take $a^*$ and **b", "Take $a^*$ and **b**"],
  ["Take $$a_*$$ and **b", "Take $$a_*$$ and **b**"],
  ["Take $$$a_*$$$ and **b", "Take $$$a_*$$$ and **b**"],
  // As the renderer reads it: closed, it's math though it starts like a price,
  // and a backslash doesn't stop the `$` after it from closing it.
  ["Take $5 + *x$ and **b", "Take $5 + *x$ and **b**"],
  ["Take $a + *x\\$ and **b", "Take $a + *x\\$ and **b**"],
  // And the next `$` closes it or nothing does.
  ["It is $x or $ y, and **mu", "It is $x or $ y, and **mu**"],
];

const HEAD = "| Name | Price |\n| --- | ---: |";

const TABLE_ROWS: Case[] = [
  // The header shows once the line under it says it is a table's.
  ["|", ""],
  ["| Name | Pri", ""],
  ["| Name | Price |", ""],
  ["| Name | Price |\n|", ""],
  ["| Name | Price |\n| --", ""],
  ["| Name | Price |\n| --- |", ""],
  ["Name | Price\n--- |", ""],
  ["Prices:\n| Name | Pri", "Prices:"],
  // A row shows once its last cell is closed.
  [`${HEAD}\n|`, HEAD],
  [`${HEAD}\n| Te`, HEAD],
  [`${HEAD}\n| Tea |`, HEAD],
  [`${HEAD}\n| Tea | **5`, HEAD],
  [`${HEAD}\n| Tea \\| coffee |`, HEAD],
  [`${HEAD}\n| Tea | 5 |\n| Cof`, `${HEAD}\n| Tea | 5 |`],
  // Without pipes at the sides, only the next line says a row is over.
  ["a | b\n--|--\n1 | 2\n3 | 4", "a | b\n--|--\n1 | 2"],
];

const ALL = [
  ...EMPHASIS,
  ...INLINE_CODE,
  ...LINKS,
  ...CITATIONS,
  ...CODE_FENCES,
  ...MATH,
  ...TABLE_ROWS,
];

/** Ways to nest Markdown: what its first line starts with, and the others. */
const CONTAINERS: [name: string, first: string, rest: string][] = [
  ["a quote", "> ", "> "],
  ["a list item", "- ", "  "],
  ["a numbered item", "1. ", "   "],
  ["a list in a quote", "> - ", ">   "],
];

const nest = (text: string, first: string, rest: string) =>
  text === ""
    ? ""
    : text
        .split("\n")
        .map((line, at) => (at === 0 ? first : rest) + line)
        .join("\n");

/** Cases that are about the lists, quotes and headings themselves. */
const STRUCTURE: Case[] = [
  ["- one\n- two **thr", "- one\n- two **thr**"],
  ["- one\n- **", "- one"],
  // A list marker alone, which under a paragraph would make it a heading.
  ["- one\n-", "- one"],
  ["Some words\n-", "Some words"],
  ["- one\n  - [nested](https://exa", "- one\n  - nested"],
  ["- one\n\n  more of `one", "- one\n\n  more of `one`"],
  ["- one\n\n  ```sh\n  ls", "- one\n\n  ```sh\n  ls\n  ```"],
  ["> Said **once\n> and **", "> Said **once\n> and**"],
  ["> Said **once\n> **", "> Said **once**"],
  ["> **Note**\n>\n> See [here](", "> **Note**\n>\n> See here"],
  // The quote has ended, and its code with it.
  ["> ```\n> code\nThen **this", "> ```\n> code\nThen **this**"],
  // A heading is a line of its own, so nothing under it pairs with it.
  ["# All *of\nit **", "# All *of\nit"],
  ["## **Title", "## **Title**"],
  // A list item holding only the start of a Citation marker.
  ["- one\n- [1", "- one"],
  // A task box that is still empty.
  ["- one\n- [", "- one"],
  ["- one\n- [x", "- one"],
  ["- one\n- [ ]", "- one"],
];

/** Markdown with nothing half-written in it. */
const COMPLETE = [
  "Some **bold**, *italic*, ~~old~~ and `code`.",
  "__bold__ and _italic_, ***both***, and **bold with *italic* inside**.",
  "5 * 3 = 15, and 2 ** 8 isn't 5 _ 3.",
  "A 2*3 grid holds 2**10 bytes.",
  "A snake_case_name, a CONSTANT_ and __init__.",
  "An escaped \\* asterisk, \\_ underscore, \\` backtick and \\[ bracket.",
  "About ~5 minutes, or ~10.",
  "[A link](https://a.test/some_path_(here)) and <https://a.test/_x>.",
  "See https://a.test/_private and www.a.test/*all for more.",
  '<span data-name="_x">HTML</span> is text.',
  "![An image](https://a.test/a.png)",
  "A claim [1][2], and the range [0, 1].",
  "It costs $5 and $10, or $$ and $$$.",
  "Inline $a^2 + b_1 * c$ and $$x_*$$ math.",
  "$$x = 1$$",
  "$$\nx = *\n\n[y](\n$$",
  "# A heading\n",
  "***",
  "- - -",
  "A heading\n---",
  "A heading\n===",
  "* one\n* two\n\n  still two",
  "- [x] done\n- [ ] to do",
  "> A quote\n> over two lines.",
  "| a | b |\n| - | - |",
  "| a | b |\n| - | - |\n| 1 | 2 |",
  "a | b\n:-- | --:",
];

/** Markers that mean nothing, because they are inside code. */
const IN_CODE = [
  "`**` makes text bold, and `[` starts a link.",
  "`` a ` b `` and `$x` and `~~`",
  "```md\n**bold\n[link](\n$$\n| a |\n```",
  "~~~\n```\n~~~",
  "> ```\n> **\n> ```",
  "- ```\n  `\n  ```",
  "    **indented code\n    [too](",
  "Before.\n\n    `indented",
];

describe("repairIncomplete", () => {
  it.each(COMPLETE)("leaves complete Markdown alone: %j", (source) => {
    expect(repairIncomplete(source)).toBe(source.trimEnd());
  });

  it.each(IN_CODE)("leaves markers inside code alone: %j", (source) => {
    expect(repairIncomplete(source)).toBe(source);
  });

  it.each([...SCRIPTED_ANSWERS, LONG_ANSWER])(
    "leaves every whole Block of $id alone",
    (answer) => {
      for (const { source } of splitBlocks(readText(answer))) {
        expect(repairIncomplete(source)).toBe(source.trimEnd());
      }
    },
  );

  it.each([...SCRIPTED_ANSWERS, LONG_ANSWER])(
    "repairs $id cut at every character",
    (answer) => {
      const text = readText(answer);

      for (let end = 0; end <= text.length; end += 1) {
        const live = splitBlocks(text.slice(0, end)).at(-1)?.source ?? "";

        expect(() => repairIncomplete(live)).not.toThrow();
        expect(() => repairIncomplete(text.slice(0, end))).not.toThrow();
      }
    },
    60_000,
  );

  it.each([...ALL, ...STRUCTURE])("shows %j as %j", (written, shown) => {
    expect(repairIncomplete(written)).toBe(shown);
  });

  describe.each(CONTAINERS)("in %s", (_, first, rest) => {
    it.each(ALL)("repairs %j the same way", (written, shown) => {
      expect(repairIncomplete(nest(written, first, rest))).toBe(
        nest(shown, first, rest),
      );
    });
  });
});
