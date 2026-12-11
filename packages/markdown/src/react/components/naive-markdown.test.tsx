// @vitest-environment jsdom
/** The renderer with nothing remembered, which the bench page measures against. */
import { cleanup, render } from "@testing-library/react";
import type { Element } from "hast";
import { afterEach, describe, expect, it } from "vitest";

import { LONG_ANSWER } from "@sahm/shared/demo";

import { Markdown, NaiveMarkdown, type MarkdownComponents } from "../index";

afterEach(cleanup);

const LONG_TEXT = LONG_ANSWER.steps.map(({ text }) => text).join("");

describe("NaiveMarkdown", () => {
  it("draws the same HTML as Markdown, part way through and at the end", () => {
    // Inside a table, a code fence, a formula, and the whole Answer.
    const cuts = [
      LONG_TEXT.indexOf("| Brackets and half") + 9,
      LONG_TEXT.indexOf("const reader") + 5,
      LONG_TEXT.indexOf("\\sum_") + 4,
      LONG_TEXT.length,
    ];

    for (const cut of cuts) {
      const text = LONG_TEXT.slice(0, cut);
      const isStreaming = cut < LONG_TEXT.length;
      const memoized = render(
        <Markdown text={text} isStreaming={isStreaming} />,
      );
      const naive = render(
        <NaiveMarkdown text={text} isStreaming={isStreaming} />,
      );

      expect(naive.container.innerHTML).toBe(memoized.container.innerHTML);
      cleanup();
    }
    // The naive renderer is slow on purpose, and it reads each Block twice.
  }, 20_000);

  it("renders every Block again for each change", () => {
    const renders: [key: number, isLive: boolean][] = [];
    const onBlockRender = (key: number, isLive: boolean) => {
      renders.push([key, isLive]);
    };
    const { rerender } = render(
      <NaiveMarkdown
        text={"One.\n\nTwo.\n\nThr"}
        onBlockRender={onBlockRender}
        isStreaming
      />,
    );
    renders.length = 0;

    rerender(
      <NaiveMarkdown
        text={"One.\n\nTwo.\n\nThree"}
        onBlockRender={onBlockRender}
        isStreaming
      />,
    );

    expect(renders).toEqual([
      [0, false],
      [1, false],
      [2, true],
    ]);
  });

  it("parses every Block each time, even one the cache holds", () => {
    const nodes: (Element | undefined)[] = [];
    const components: MarkdownComponents = {
      p: ({ node, children }) => {
        nodes.push(node);

        return <p>{children}</p>;
      },
    };
    const text = "Already read by the other one.";

    render(<Markdown text={text} components={components} />).unmount();
    const { rerender } = render(
      <NaiveMarkdown text={text} components={components} />,
    );
    rerender(<NaiveMarkdown text={text} components={components} />);

    expect(new Set(nodes).size).toBe(3);
  });
});
