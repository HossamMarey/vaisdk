import type { Element, Root, RootContent } from "hast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { describe, expect, it } from "vitest";

import { rehypeCitations } from "../index";

const parseWithCitations = (markdown: string): Root => {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeCitations);

  return processor.runSync(processor.parse(markdown));
};

const collectCitations = (node: Root | RootContent): Element[] => {
  if (node.type === "element" && node.tagName === "citation-marker") {
    return [node];
  }
  if ("children" in node) {
    return node.children.flatMap((child) => collectCitations(child));
  }

  return [];
};

const citationNumbers = (markdown: string): string[] =>
  collectCitations(parseWithCitations(markdown)).map((node) =>
    String(node.properties.dataCitation ?? ""),
  );

describe("rehypeCitations", () => {
  it("turns a numbered marker into a citation-marker element keeping its text", () => {
    const markers = collectCitations(
      parseWithCitations("React 19 adds Actions [2] for forms."),
    );

    expect(markers).toHaveLength(1);
    expect(markers[0]?.properties.dataCitation).toBe("2");
    expect(markers[0]?.children).toEqual([{ type: "text", value: "[2]" }]);
  });

  it("turns adjacent markers like [1][2][3] into separate citation elements", () => {
    expect(citationNumbers("Integrated with Suspense [1][2][3].")).toEqual([
      "1",
      "2",
      "3",
    ]);
  });

  it("handles multi-digit markers and ignores [0] or non-numeric brackets", () => {
    expect(
      citationNumbers(
        "Item [12], zero [0], leading [01], word [abc], empty [].",
      ),
    ).toEqual(["12"]);
  });

  it.each([
    ["inline code", "Use `items[1]` here."],
    ["a fenced code block", "```ts\nconst x = list[1];\n```"],
    ["a link's text", "Read [section [1]](https://example.com) now."],
    ["a link whose text is a number", "Read [1](https://example.com) now."],
  ])("leaves markers in %s as plain text", (_, markdown) => {
    expect(citationNumbers(markdown)).toEqual([]);
  });

  it("finds markers inside headings, lists, bold text, quotes and tables", () => {
    const markdown = [
      "## Heading [1]",
      "",
      "- Item with **bold [2]**",
      "",
      "> Quote [3]",
      "",
      "| Col |\n| --- |\n| Cell [4] |",
    ].join("\n");

    expect(citationNumbers(markdown)).toEqual(["1", "2", "3", "4"]);
  });
});
