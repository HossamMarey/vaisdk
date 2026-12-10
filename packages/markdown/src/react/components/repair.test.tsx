// @vitest-environment jsdom
/** Repair as it's seen: only on the Live block, and only in what's drawn. */
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Markdown, useMarkdownBlock, type MarkdownComponents } from "../index";

afterEach(cleanup);

const textsOf = (container: HTMLElement, selector: string) =>
  Array.from(container.querySelectorAll(selector), (found) =>
    found.textContent?.trim(),
  );

describe("Repair in the renderer", () => {
  it("is for the Live block only", () => {
    const text = "A **lone marker.\n\nThen **bold wor";
    const { container, rerender } = render(
      <Markdown text={text} isStreaming />,
    );

    expect(textsOf(container, "p")).toEqual([
      "A **lone marker.",
      "Then bold wor",
    ]);
    expect(textsOf(container, "strong")).toEqual(["bold wor"]);

    // Stopped: what arrived is shown as written.
    rerender(<Markdown text={text} />);

    expect(textsOf(container, "p")).toEqual([
      "A **lone marker.",
      "Then **bold wor",
    ]);
  });

  it("shows an unfinished math block as the text it is", () => {
    const math = "$$\n- \\frac{a_1}{2} *b* [c](d) <e>\n= `f` | g \\\\";
    const { container } = render(<Markdown text={math} isStreaming />);

    expect(container.textContent).toBe(math);
    expect(container.querySelector("em, a, code, li, h2, table")).toBeNull();
  });

  it("leaves components the Block's source as written", () => {
    const components: MarkdownComponents = {
      pre: function Code() {
        const { source } = useMarkdownBlock();

        return <pre>{source}</pre>;
      },
    };
    const { container } = render(
      <Markdown text={"```ts\nconst a"} components={components} isStreaming />,
    );

    // So a component can tell that its fence hasn't closed.
    expect(container.querySelector("pre")?.textContent).toBe("```ts\nconst a");
  });
});
