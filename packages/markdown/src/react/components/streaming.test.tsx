// @vitest-environment jsdom
/** A Markdown text as it grows, one token at a time. */
import { cleanup, render } from "@testing-library/react";
import type { Element, ElementContent } from "hast";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { splitBlocks } from "../../index";
import { Markdown, useMarkdownBlock, type MarkdownComponents } from "../index";

afterEach(cleanup);

const liveTexts = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll("[data-live]"),
    (block) => block.textContent,
  );

describe("the Live block", () => {
  it("is the last Block while the text is streaming", () => {
    const { container, rerender } = render(
      <Markdown text={"One.\n\nTwo.\n\nThr"} isStreaming />,
    );

    expect(liveTexts(container)).toEqual(["Thr"]);

    rerender(<Markdown text={"One.\n\nTwo.\n\nThree.\n\nFo"} isStreaming />);

    expect(liveTexts(container)).toEqual(["Fo"]);
  });

  it("becomes final when the streaming ends", () => {
    const { container, rerender } = render(
      <Markdown text={"One.\n\nTw"} isStreaming />,
    );

    rerender(<Markdown text={"One.\n\nTw"} />);

    expect(liveTexts(container)).toEqual([]);
    expect(container.textContent).toBe("One.Tw");
  });

  it("tells the components inside it, with the Block's source", () => {
    const components: MarkdownComponents = {
      p: function Paragraph() {
        const { source, isLive } = useMarkdownBlock();

        return <p>{`${source}|${isLive ? "live" : "final"}`}</p>;
      },
    };
    const text = "**One.**\n\nTwo";
    const { container, rerender } = render(
      <Markdown text={text} components={components} isStreaming />,
    );
    const paragraphs = () =>
      Array.from(container.querySelectorAll("p"), (p) => p.textContent);

    expect(paragraphs()).toEqual(["**One.**|final", "Two|live"]);

    rerender(<Markdown text={text} components={components} />);

    expect(paragraphs()).toEqual(["**One.**|final", "Two|final"]);
  });
});

/** One kind of Block each, with a name that no other Block shares. */
const KINDS: [tag: string, write: (name: string) => string][] = [
  ["h3", (name) => `## Heading ${name}`],
  ["p", (name) => `Paragraph ${name} has **bold**, \`code\` and *more* words.`],
  [
    "ul",
    (name) => `- first of ${name}\n- second, with [a link](https://a.test)`,
  ],
  ["blockquote", (name) => `> Quote ${name}, said once\n> over two lines.`],
  ["pre", (name) => `\`\`\`ts\nconst ${name} = 1;\n\nuse(${name});\n\`\`\``],
  ["table", (name) => `| ${name} | Price |\n| --- | --- |\n| Tea | 5 |`],
];

const TOKEN_LENGTH = 4;
const TOKEN_COUNT = 2000;

/** An Answer of at least 2,000 tokens, and what each of its Blocks holds. */
const writeLongAnswer = () => {
  const blocks: { tag: string; name: string; source: string }[] = [];
  let length = 0;

  while (length < TOKEN_COUNT * TOKEN_LENGTH) {
    const [tag, write] = KINDS[blocks.length % KINDS.length]!;
    const name = `x${blocks.length}x`;
    const source = write(name);

    blocks.push({ tag, name, source });
    length += source.length + 2;
  }

  return { blocks, text: blocks.map(({ source }) => source).join("\n\n") };
};

const readText = (node: Element | ElementContent): string => {
  if (node.type === "element") {
    return node.children.map(readText).join("");
  }
  return node.type === "text" ? node.value : "";
};

describe("a long Answer fed one token at a time", () => {
  it("renders each Final block exactly once", () => {
    const { blocks, text } = writeLongAnswer();
    /** Every render of an element: its tag, its words, how far its source ran. */
    const renders: { tag: string; text: string; end: number | undefined }[] =
      [];
    const spy = (tag: string) =>
      function Spy({ node, ...props }: { node?: Element | undefined }) {
        renders.push({
          tag,
          text: node ? readText(node) : "",
          end: node?.position?.end.offset,
        });

        return createElement(tag, props);
      };
    const components = Object.fromEntries(
      KINDS.map(([tag]) => [tag, spy(tag)]),
    ) as MarkdownComponents;

    const { rerender } = render(<Markdown text="" components={components} />);
    let tokens = 0;

    for (let end = TOKEN_LENGTH; end < text.length + TOKEN_LENGTH;) {
      rerender(
        <Markdown
          text={text.slice(0, end)}
          components={components}
          isStreaming
        />,
      );
      tokens += 1;
      end += TOKEN_LENGTH;
    }
    rerender(<Markdown text={text} components={components} />);

    expect(tokens).toBeGreaterThanOrEqual(TOKEN_COUNT);
    expect(splitBlocks(text)).toHaveLength(blocks.length);
    // A render of a whole Block is one whose element ran to the Block's end.
    const wholeRenders = blocks.map(
      ({ tag, name, source }) =>
        renders.filter(
          (render) =>
            render.tag === tag &&
            render.text.includes(name) &&
            render.end === source.length,
        ).length,
    );
    expect(wholeRenders).toEqual(blocks.map(() => 1));
  }, 60_000);
});
