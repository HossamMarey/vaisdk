// @vitest-environment jsdom
/** Final blocks stay parsed after they leave the screen. */
import { cleanup, render } from "@testing-library/react";
import type { Element } from "hast";
import { afterEach, describe, expect, it } from "vitest";

import { PARSE_CACHE_LIMIT } from "../constants/parse-cache.const";
import {
  clearParseCache,
  getBlockDirs,
  Markdown,
  type MarkdownComponents,
} from "../index";

afterEach(cleanup);

/**
 * Collects the HTML node behind each paragraph drawn. The same node twice means
 * its Markdown was parsed once.
 */
const watchParagraphs = () => {
  const nodes: (Element | undefined)[] = [];
  const components: MarkdownComponents = {
    p: ({ node, children }) => {
      nodes.push(node);

      return <p>{children}</p>;
    },
  };

  return { nodes, components };
};

/** Shows the text, takes it off the screen, and gives what it was drawn from. */
const showOnce = (text: string, isStreaming = false) => {
  const { nodes, components } = watchParagraphs();

  render(
    <Markdown text={text} isStreaming={isStreaming} components={components} />,
  ).unmount();

  return nodes;
};

/** A paragraph of about this many characters, unlike one of another name. */
const writeParagraph = (name: string, length: number) =>
  `${name}${" word".repeat(Math.ceil(length / 5))}`;

describe("the parse cache", () => {
  it("doesn't parse an Answer again when it's removed and shown again", () => {
    const text = "Shown first.\n\nThen removed.";

    const before = showOnce(text);
    const after = showOnce(text);

    expect(after).toHaveLength(2);
    expect(after[0]).toBe(before[0]);
    expect(after[1]).toBe(before[1]);
  });

  it("never keeps the Live block", () => {
    const text = "Settled already.\n\nStill growing";

    const before = showOnce(text, true);
    const after = showOnce(text, true);

    expect(after[0]).toBe(before[0]);
    expect(after[1]).not.toBe(before[1]);
  });

  it("never keeps what Repair made of the Live block", () => {
    // Repair draws this as the finished paragraph under it.
    const [repaired] = showOnce("Half **bold", true);

    expect(showOnce("Half **bold**")[0]).not.toBe(repaired);
  });

  it("keeps a Block apart from the same one with its line breaks kept", () => {
    const text = "One line\nand another.";
    const countBreaks = (shouldKeepLineBreaks: boolean) => {
      const { container, unmount } = render(
        <Markdown text={text} shouldKeepLineBreaks={shouldKeepLineBreaks} />,
      );
      const count = container.querySelectorAll("br").length;
      unmount();

      return count;
    };

    expect([false, true, false, true].map(countBreaks)).toEqual([0, 1, 0, 1]);
  });

  it("never changes a tree it has kept", () => {
    const text = "Kept **as it was**, with a marker [1] and `code`.";
    const [parsed] = showOnce(text);
    const asParsed = structuredClone(parsed);

    showOnce(text);
    getBlockDirs(text, { inherited: "ltr" });

    expect(parsed).toEqual(asParsed);
  });

  it("keeps the Live block once it's final, without drawing it again", () => {
    const text = "Streamed to its end.";
    const { nodes, components } = watchParagraphs();
    const { rerender, unmount } = render(
      <Markdown text={text} components={components} isStreaming />,
    );

    rerender(<Markdown text={text} components={components} />);
    unmount();

    expect(nodes).toHaveLength(1);
    expect(showOnce(text)[0]).toBe(nodes[0]);
  });

  it("parses everything again once it's emptied", () => {
    const text = "Kept until emptied.";
    const [before] = showOnce(text);

    clearParseCache();
    const [after] = showOnce(text);

    expect(after).not.toBe(before);
    // And it keeps working afterwards.
    expect(showOnce(text)[0]).toBe(after);
  });

  it("stays within its limit, dropping what was shown longest ago", () => {
    // Three of these fit in the cache, and four don't.
    const [first, second, third, fourth] = ["A", "B", "C", "D"].map((name) =>
      writeParagraph(name, PARSE_CACHE_LIMIT / 3.5),
    ) as [string, string, string, string];

    const [parsedFirst] = showOnce(first);
    const [parsedSecond] = showOnce(second);
    showOnce(third);
    // Shown again, so the second is now the one shown longest ago.
    showOnce(first);
    showOnce(fourth);

    expect(showOnce(first)[0]).toBe(parsedFirst);
    expect(showOnce(second)[0]).not.toBe(parsedSecond);
  });
});
