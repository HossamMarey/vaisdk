// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Markdown } from "../index";

afterEach(cleanup);

/** The HTML's text, with `⏎` where a line is broken. */
const readLines = (container: HTMLElement, selector: string) =>
  Array.from(container.querySelectorAll(selector), (element) =>
    element.innerHTML.replace(/<br>\n?/g, "⏎").replace(/<[^>]+>/g, ""),
  );

describe("shouldKeepLineBreaks", () => {
  it.each([
    ["a paragraph", "One\nTwo\nThree", "p", ["One⏎Two⏎Three"]],
    ["Windows line endings", "One\r\nTwo", "p", ["One⏎Two"]],
    ["spaces around the break", "One \n  Two", "p", ["One⏎Two"]],
    ["inside bold", "**One\nTwo**", "p", ["One⏎Two"]],
    ["a list item", "- One\n  Two\n- Three", "li", ["One⏎Two", "Three"]],
    ["a quote", "> One\n> Two", "blockquote p", ["One⏎Two"]],
    ["a hard break, once", "One  \nTwo\\\nThree", "p", ["One⏎Two⏎Three"]],
    ["a blank line, as two paragraphs", "One\n\nTwo", "p", ["One", "Two"]],
  ])("keeps the line breaks of %s", (_, text, selector, expected) => {
    const { container } = render(
      <Markdown text={text} shouldKeepLineBreaks />,
    );

    expect(readLines(container, selector)).toEqual(expected);
  });

  it("leaves code as it was written", () => {
    const { container } = render(
      <Markdown text={"```\nOne\nTwo\n```"} shouldKeepLineBreaks />,
    );

    expect(container.querySelector("pre")?.textContent).toBe("One\nTwo\n");
    expect(container.querySelector("br")).toBeNull();
  });

  it("is off unless asked for", () => {
    const { container } = render(<Markdown text={"One\nTwo"} />);

    expect(container.querySelector("br")).toBeNull();
  });

  it("applies to a Block that was already drawn without it", () => {
    const { container, rerender } = render(<Markdown text={"One\nTwo"} />);

    rerender(<Markdown text={"One\nTwo"} shouldKeepLineBreaks />);

    expect(container.querySelector("br")).not.toBeNull();
  });
});
