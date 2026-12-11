// @vitest-environment jsdom
/** Each Block's own direction, as an Answer streams in. */
import { cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { Markdown, type MarkdownComponents } from "../index";

afterEach(cleanup);

const ARABIC = "هذه جملة عربية طويلة بما يكفي لأن تحدد اتجاهها وحدها دون غيرها";
const ENGLISH =
  "This is a long enough English sentence to settle its own direction alone";

const readBlocks = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("[data-markdown-block]"), (block) => [
    block.getAttribute("dir"),
    block.getAttribute("lang"),
  ]);

describe("a Block's direction", () => {
  it("is set with its language on the Block's element", () => {
    const { container } = render(
      <Markdown text={`React ${ARABIC}\n\n${ENGLISH}\n\n${ARABIC}`} />,
    );

    expect(readBlocks(container)).toEqual([
      ["rtl", "ar"],
      ["ltr", "en"],
      ["rtl", "ar"],
    ]);
  });

  it("starts from the direction it inherits", () => {
    const { container } = render(<Markdown text="١٢٣" inheritedDir="rtl" />);

    expect(readBlocks(container)).toEqual([["rtl", "ar"]]);
  });

  it("goes with the class the Block is given", () => {
    const { container } = render(
      <Markdown text="Hello" blockClassName="body" />,
    );

    expect(container.querySelector("[data-markdown-block]")).toHaveProperty(
      "className",
      "body",
    );
  });

  it("changes at most once while an Answer streams, and ends as when drawn again", () => {
    const text = [
      `${ENGLISH}.`,
      `React ${ARABIC} وهذا مثال آخر`,
      "- Tea is good\n- شاي",
      ARABIC,
      "ok",
    ].join("\n\n");
    const { container, rerender } = render(<Markdown text="" isStreaming />);
    const history: (string | null)[][] = [];

    const record = () =>
      readBlocks(container).forEach(([dir], index) => {
        (history[index] ??= []).push(dir ?? null);
      });

    // Four characters at a time, as tokens arrive.
    for (let end = 1; end <= text.length; end += 4) {
      rerender(<Markdown text={text.slice(0, end)} isStreaming />);
      record();
    }
    // Then the stream ends, and the Live block is final.
    rerender(<Markdown text={text} />);
    record();
    const drawn = render(<Markdown text={text} />).container;
    const final = readBlocks(drawn).map(([dir]) => dir);

    expect(history).toHaveLength(final.length);
    history.forEach((dirs, index) => {
      const changes = dirs.filter((dir, at) => at > 0 && dir !== dirs[at - 1]);

      expect(changes.length).toBeLessThanOrEqual(1);
      expect(dirs.at(-1)).toBe(final[index]);
    });
  });

  it("doesn't draw a Final block again when the Live block settles", () => {
    let renders = 0;
    const components: MarkdownComponents = {
      p: function Paragraph({ children }) {
        renders += 1;

        return createElement("p", null, children);
      },
    };
    const first = `${ARABIC}.\n\n`;
    const words = "React is a library for building user interfaces with parts";
    const { container, rerender } = render(
      <Markdown
        text={`${first}${words.slice(0, 20)}`}
        components={components}
        isStreaming
      />,
    );
    const dirs = () => readBlocks(container).map(([dir]) => dir);

    expect(dirs()).toEqual(["rtl", "rtl"]);
    renders = 0;

    // The Live block gets its tenth word: it settles, to the other direction.
    rerender(
      <Markdown
        text={`${first}${words} `}
        components={components}
        isStreaming
      />,
    );

    expect(dirs()).toEqual(["rtl", "ltr"]);
    // Only the Live block's own paragraph.
    expect(renders).toBe(1);
  });
});
