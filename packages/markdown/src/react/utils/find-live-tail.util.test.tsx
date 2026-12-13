// @vitest-environment jsdom
/** The Live block marks its deepest trailing prose element with `data-live-tail`. */
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Markdown } from "../index";

afterEach(cleanup);

const getLiveTail = (container: HTMLElement) =>
  container.querySelector("[data-live-tail]");

describe("Live block tail marker", () => {
  it("marks the trailing paragraph while streaming and removes it when final", () => {
    const { container, rerender } = render(
      <Markdown text={"First block.\n\nSecond streaming"} isStreaming />,
    );

    const tail = getLiveTail(container);
    expect(tail?.tagName).toBe("P");
    expect(tail?.textContent).toBe("Second streaming");
    expect(container.querySelectorAll("[data-live-tail]")).toHaveLength(1);

    rerender(<Markdown text={"First block.\n\nSecond streaming"} />);
    expect(getLiveTail(container)).toBeNull();
  });

  it("marks the deepest item of a third-level nested list", () => {
    const markdown = [
      "- Level 1",
      "  - Level 2",
      "    - Level 3 streaming",
    ].join("\n");
    const { container } = render(<Markdown text={markdown} isStreaming />);

    const tail = getLiveTail(container);
    expect(tail?.tagName).toBe("LI");
    expect(tail?.textContent).toBe("Level 3 streaming");
    expect(container.querySelectorAll("[data-live-tail]")).toHaveLength(1);
  });

  it("marks the deepest item of a quoted list", () => {
    const markdown = [
      "> - Quoted first",
      "> - Quoted second",
      ">   - Quoted nested",
    ].join("\n");
    const { container } = render(<Markdown text={markdown} isStreaming />);

    const tail = getLiveTail(container);
    expect(tail?.tagName).toBe("LI");
    expect(tail?.textContent).toBe("Quoted nested");
    expect(container.querySelectorAll("[data-live-tail]")).toHaveLength(1);
  });

  it("marks the deepest paragraph inside a quoted nested blockquote", () => {
    const markdown = "> Outer\n>\n> > Inner quote";
    const { container } = render(<Markdown text={markdown} isStreaming />);

    const tail = getLiveTail(container);
    expect(tail?.tagName).toBe("P");
    expect(tail?.textContent).toBe("Inner quote");
  });

  it("falls back to the Live block itself for non-prose blocks such as code fences", () => {
    const markdown = "```ts\nconst x = 1;\n```";
    const { container } = render(<Markdown text={markdown} isStreaming />);

    const tail = getLiveTail(container);
    expect(tail?.hasAttribute("data-markdown-block")).toBe(true);
    expect(tail?.hasAttribute("data-live")).toBe(true);
  });
});
