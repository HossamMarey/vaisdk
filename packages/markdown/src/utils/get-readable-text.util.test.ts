import { describe, expect, it } from "vitest";

import { getReadableText } from "../index";

describe("getReadableText", () => {
  it("gives the words of each Block, without Markdown markers", () => {
    const text = [
      "## Reading a **stream**",
      "Each _chunk_ arrives as ~~bytes~~ `text`.",
      "> Quoted words",
    ].join("\n\n");

    expect(getReadableText(text)).toEqual([
      "Reading a stream",
      "Each chunk arrives as bytes text.",
      "Quoted words",
    ]);
  });

  it("keeps each list item, table cell and code block apart", () => {
    const text = [
      "- first item\n  - nested item\n- second item",
      "| City | People |\n| --- | --- |\n| Cairo | **22** million |",
      "```ts\nconst a = 1;\nconst b = 2;\n```",
    ].join("\n\n");

    expect(getReadableText(text)).toEqual([
      "first item",
      "nested item",
      "second item",
      "City",
      "People",
      "Cairo",
      "22 million",
      "const a = 1;\nconst b = 2;",
    ]);
  });

  it("reads a link's words and not its address", () => {
    expect(
      getReadableText(
        "See [the docs](https://react.dev/learn) and ![a chart](https://example.com/a.png).",
      ),
    ).toEqual(["See the docs and a chart."]);
  });

  it("leaves out math, diagrams and charts", () => {
    const text = [
      "The area is $\\pi r^2$ here.",
      "$$\nE = mc^2\n$$",
      "```mermaid\ngraph TD\n  A --> B\n```",
      '```chart\n{ "type": "bar" }\n```',
      "```Mermaid\ngraph LR\n```",
      "```math\nx^2\n```",
      "It costs $5 and $10.",
    ].join("\n\n");

    expect(getReadableText(text)).toEqual([
      "The area is  here.",
      "It costs $5 and $10.",
    ]);
  });

  it("leaves out Citations, and keeps a marker that is only text", () => {
    const text = "Streams are fast [1], they say [7].";

    expect(
      getReadableText(text, { isCitation: (number) => number === 1 }),
    ).toEqual(["Streams are fast , they say [7]."]);
    // The person's own Message has none.
    expect(getReadableText(text)).toEqual([text]);
  });

  it("reads a still-streaming text as it is shown, with half-written syntax repaired", () => {
    const text = "Done.\n\nThis is **bol";

    expect(getReadableText(text, { isStreaming: true })).toEqual([
      "Done.",
      "This is bol",
    ]);
    expect(getReadableText(text)).toEqual(["Done.", "This is **bol"]);
  });
});
