// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Markdown } from "../index";

afterEach(cleanup);

const renderMarkdown = (text: string) =>
  render(<Markdown text={text} />).container;

const textsOf = (container: HTMLElement, selector: string) =>
  Array.from(container.querySelectorAll(selector), (element) =>
    element.textContent?.trim(),
  );

describe("Markdown", () => {
  it.each([
    ["bold", "Some **bold** words", "strong", "bold"],
    ["italic", "Some *italic* words", "em", "italic"],
    ["strikethrough", "Some ~~old~~ words", "del", "old"],
    ["inline code", "Call `reverse()` now", "code", "reverse()"],
    ["a quote", "> Said once", "blockquote p", "Said once"],
    ["a list", "- one\n- two", "ul > li", "one"],
    ["a numbered list", "1. one\n2. two", "ol > li", "one"],
    ["a code fence", "```ts\nconst a = 1;\n```", "pre > code", "const a = 1;"],
  ])("formats %s", (_, text, selector, expected) => {
    const container = renderMarkdown(text);

    expect(textsOf(container, selector)[0]).toBe(expected);
    expect(container.textContent).not.toMatch(/[*~`>]/);
  });

  it("draws a divider", () => {
    expect(
      renderMarkdown("Above\n\n---\n\nBelow").querySelector("hr"),
    ).not.toBe(null);
  });

  it("draws a task list, ticked where done", () => {
    const boxes = renderMarkdown(
      "- [x] done\n- [ ] to do",
    ).querySelectorAll<HTMLInputElement>("li input[type='checkbox']");

    expect(Array.from(boxes, (box) => [box.checked, box.disabled])).toEqual([
      [true, true],
      [false, true],
    ]);
  });

  it("draws a table, keeping the alignment written for each column", () => {
    const container = renderMarkdown(
      "| Name | Price |\n| :--- | ---: |\n| Tea | 5 |",
    );

    expect(textsOf(container, "th")).toEqual(["Name", "Price"]);
    expect(textsOf(container, "td")).toEqual(["Tea", "5"]);
    expect(
      Array.from(
        container.querySelectorAll("td"),
        (cell) => cell.style.textAlign,
      ),
    ).toEqual(["left", "right"]);
  });
});

describe("raw HTML", () => {
  it.each([
    "<script>alert(1)</script>",
    '<img src="x" onerror="alert(1)">',
    '<div>\n<a href="javascript:alert(1)">click</a>\n</div>',
    "<!-- a comment -->",
  ])("shows %j as text, exactly as written", (html) => {
    const container = renderMarkdown(html);

    expect(container.textContent).toBe(html);
    expect(container.querySelector("script, img, a")).toBeNull();
  });

  it("shows HTML inside a sentence as text", () => {
    const container = renderMarkdown('Press <kbd onclick="x()">Esc</kbd> now');

    expect(container.querySelector("p")?.textContent).toBe(
      'Press <kbd onclick="x()">Esc</kbd> now',
    );
    expect(container.querySelector("kbd")).toBeNull();
  });
});

describe("links", () => {
  it.each([
    ["[docs](https://example.com/a)", "https://example.com/a"],
    ["[docs](http://example.com)", "http://example.com"],
    ["[docs](HTTPS://example.com)", "HTTPS://example.com"],
    ["[docs](mailto:a@example.com)", "mailto:a@example.com"],
    ["<https://example.com>", "https://example.com"],
    ["See www.example.com today", "http://www.example.com"],
  ])("opens %j in a new tab with no opener", (text, href) => {
    const link = renderMarkdown(text).querySelector("a");

    expect(link?.getAttribute("href")).toBe(href);
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "&#106;avascript:alert(1)",
    "data:text/html,hi",
    "vbscript:x",
    "file:///etc/passwd",
    "ftp://example.com",
    "tel:123",
    "/chat",
    "//example.com",
    "#section",
    "",
  ])("leaves a link to %j as plain text", (address) => {
    const container = renderMarkdown(`Read [**the** docs](${address}) now`);

    expect(container.querySelector("a")).toBeNull();
    expect(container.querySelector("p")?.textContent).toBe("Read the docs now");
    expect(container.querySelector("strong")?.textContent).toBe("the");
  });
});

describe("images", () => {
  it("shows an image as a link with its alt text, loading nothing", () => {
    const container = renderMarkdown("![A chart](https://example.com/c.png)");
    const link = container.querySelector("a");

    expect(container.querySelector("img")).toBeNull();
    expect(link?.textContent).toBe("A chart");
    expect(link?.getAttribute("href")).toBe("https://example.com/c.png");
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("names an image with no alt text by its address", () => {
    const link = renderMarkdown("![](https://example.com/c.png)").querySelector(
      "a",
    );

    expect(link?.textContent).toBe("https://example.com/c.png");
  });

  it("shows only the alt text of an image at an unsafe address", () => {
    const container = renderMarkdown("![A dot](data:image/png;base64,AAAA)");

    expect(container.querySelector("img, a")).toBeNull();
    expect(container.textContent).toBe("A dot");
  });

  it("keeps a linked image as one link, to where it pointed", () => {
    const container = renderMarkdown(
      "[![Logo](https://example.com/logo.png)](https://example.com)",
    );
    const links = container.querySelectorAll("a");

    expect(container.querySelector("img")).toBeNull();
    expect(links).toHaveLength(1);
    expect(links[0]?.textContent).toBe("Logo");
    expect(links[0]?.getAttribute("href")).toBe("https://example.com");
  });

  it("links an image inside a link that isn't clickable", () => {
    const link = renderMarkdown(
      "[![Logo](https://example.com/logo.png)](/home)",
    ).querySelector("a");

    expect(link?.getAttribute("href")).toBe("https://example.com/logo.png");
  });
});

describe("reference-style links and footnotes", () => {
  it.each([
    "[docs]: https://example.com",
    "Read [the docs][docs] now",
    "A claim[^1]",
    "[^1]: The footnote",
  ])("stay readable text: %j", (text) => {
    expect(renderMarkdown(text).textContent).toBe(text);
  });

  it("stay readable even with the definition in the same Block", () => {
    const text = "Read [the docs][docs]\n[docs]: /x";

    expect(renderMarkdown(text).textContent).toBe(text);
  });
});

describe("headings", () => {
  it("start one level below the page's title", () => {
    const container = renderMarkdown(
      [
        "# One",
        "## Two",
        "### Three",
        "#### Four",
        "##### Five",
        "###### Six",
      ].join("\n\n"),
    );

    expect(
      Array.from(
        container.querySelectorAll("h1, h2, h3, h4, h5, h6"),
        (heading) => `${heading.tagName} ${heading.textContent}`,
      ),
    ).toEqual(["H2 One", "H3 Two", "H4 Three", "H5 Four", "H6 Five", "H6 Six"]);
  });
});

describe("citations", () => {
  it("keeps markers as plain text when no citation component is provided", () => {
    const container = renderMarkdown("Claim [1] and [2][3].");

    expect(container.textContent).toBe("Claim [1] and [2][3].");
    expect(container.querySelector("a, button")).toBeNull();
  });

  it("draws prose markers through citation-marker while leaving code, links and raw HTML alone", () => {
    const { container } = render(
      <Markdown
        text={[
          "Fact [1][2] and `arr[3]` and [see [4]](https://example.com).",
          "",
          "<div>[5]</div>",
        ].join("\n")}
        components={{
          "citation-marker": ({ "data-citation": citation, children }) => (
            <span data-chip={citation}>{children}</span>
          ),
        }}
      />,
    );

    expect(
      Array.from(container.querySelectorAll("[data-chip]"), (el) => [
        el.getAttribute("data-chip"),
        el.textContent,
      ]),
    ).toEqual([
      ["1", "[1]"],
      ["2", "[2]"],
    ]);
    expect(container.querySelector("code")?.textContent).toBe("arr[3]");
    expect(container.querySelector("a")?.textContent).toBe("see [4]");
    expect(container.textContent).toContain("<div>[5]</div>");
  });
});
