// @vitest-environment jsdom
/** The renderer with nothing remembered, which the bench page measures against. */
import { cleanup, render } from "@testing-library/react";
import type { Element } from "hast";
import { afterEach, describe, expect, it } from "vitest";

import { LONG_ANSWER } from "@sahm/shared/demo";

import { Markdown, NaiveMarkdown, type MarkdownComponents } from "../index";

afterEach(cleanup);

const LONG_TEXT = LONG_ANSWER.steps.map(({ text }) => text).join("");

const SECTIONS = LONG_TEXT.split(/(?=^## )/m);

/** The long Answer's section that holds `marker`, up to `offset` into it. */
const cutInside = (marker: string, offset: number) => {
  // A marker the long Answer no longer holds fails the file here.
  const section = SECTIONS.find((part) => part.includes(marker))!;

  return section.slice(0, section.indexOf(marker) + offset);
};

describe("NaiveMarkdown", () => {
  // One case each, and only as much of the Answer as it needs: every case
  // draws its text twice, which is slow on a busy machine.
  it.each([
    ["inside a table", cutInside("| Brackets and half", 9), true],
    ["inside a code fence", cutInside("const reader", 5), true],
    ["inside a formula", cutInside("\\sum_", 4), true],
    ["at the end of the long Answer", LONG_TEXT, false],
  ])("draws the same HTML as Markdown %s", (_, text, isStreaming) => {
    const memoized = render(<Markdown text={text} isStreaming={isStreaming} />);
    const naive = render(
      <NaiveMarkdown text={text} isStreaming={isStreaming} />,
    );

    expect(naive.container.innerHTML).toBe(memoized.container.innerHTML);
  });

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
