// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Markdown } from "../index";

afterEach(cleanup);

const renderMarkdown = (text: string) =>
  render(<Markdown text={text} />).container;

/** The TeX of every formula that was drawn, read from its MathML. */
const formulasOf = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll("math annotation[encoding='application/x-tex']"),
    (annotation) => annotation.textContent?.trim(),
  );

describe("math", () => {
  it("draws inline math as a formula", () => {
    const container = renderMarkdown("Solve $ax^2 + c = 0$ now");

    expect(formulasOf(container)).toEqual(["ax^2 + c = 0"]);
    expect(container.textContent).not.toContain("$");
  });

  it.each([
    ["on lines of its own", "$$\nx = 1\n$$"],
    ["written on one line", "$$x = 1$$"],
    ["with spaces inside, on one line", "$$ x = 1 $$"],
    ["inside a sentence", "So $$x = 1$$ holds"],
    ["inside a quote", "> $$\n> x = 1\n> $$"],
    ["in a `math` fence", "```math\nx = 1\n```"],
  ])("draws display math %s", (_, text) => {
    const container = renderMarkdown(text);

    expect(formulasOf(container)).toEqual(["x = 1"]);
    expect(container.querySelector("math")?.getAttribute("display")).toBe(
      "block",
    );
    expect(container.textContent).not.toMatch(/[$`]/);
  });

  it.each([
    ["inline", "$x$", null],
    // It can be wider than the screen, so the keyboard has to reach it.
    ["display", "$$x$$", "0"],
  ])("makes %s math an LTR island", (kind, text, tabIndex) => {
    const island = renderMarkdown(text).querySelector(`[data-math="${kind}"]`);

    expect(island?.getAttribute("dir")).toBe("ltr");
    expect(island?.getAttribute("lang")).toBe("en");
    expect(island?.getAttribute("tabindex")).toBe(tabIndex);
    expect(island?.querySelector(".katex")).not.toBeNull();
  });

  it("holds no Citations, even where its TeX looks like one", () => {
    const container = renderMarkdown("$a[1]$ is cited [2]");

    expect(formulasOf(container)).toEqual(["a[1]"]);
    expect(
      Array.from(
        container.querySelectorAll("citation-marker"),
        (marker) => marker.textContent,
      ),
    ).toEqual(["[2]"]);
  });

  it("gives screen readers the MathML, and only that", () => {
    const container = renderMarkdown("$x^2$");

    expect(container.querySelector("math msup")).not.toBeNull();
    expect(
      container.querySelector("math")?.closest("[aria-hidden='true']"),
    ).toBeNull();
    expect(
      container.querySelector(".katex-html")?.getAttribute("aria-hidden"),
    ).toBe("true");
  });
});

/** Anything KaTeX drew in its error color, or left behind as an error. */
const RED = ".katex-error, [style*='color']";

describe("broken math", () => {
  it.each([
    ["an unfinished command", String.raw`\frac{1}`],
    ["an unknown command", String.raw`\nope + 1`],
    ["an unclosed group", "x^{2"],
  ])("shows its source for %s, never in red", (_, tex) => {
    const container = renderMarkdown(`Here: $${tex}$ done`);

    expect(container.querySelector("p code")?.textContent).toBe(tex);
    expect(container.querySelector("p")?.textContent).toBe(`Here: ${tex} done`);
    expect(container.querySelector(`.katex, ${RED}`)).toBeNull();
  });

  it("shows broken display math as a code block", () => {
    const container = renderMarkdown("$$\n\\frac{1}\n$$");

    expect(container.querySelector("pre > code")?.textContent).toBe(
      "\\frac{1}",
    );
    expect(container.querySelector(`.katex, ${RED}`)).toBeNull();
  });

  it("leaves the formulas around it drawn", () => {
    const container = renderMarkdown(String.raw`$a$, $\nope$ and $b$`);

    expect(formulasOf(container)).toEqual(["a", "b"]);
  });
});

describe("KaTeX's commands that load or link to things", () => {
  it.each([
    String.raw`\href{https://example.com}{x}`,
    String.raw`\href{javascript:alert(1)}{x}`,
    String.raw`\href{java&#58;script}{x}`,
    String.raw`\url{https://example.com}`,
    String.raw`\includegraphics{https://example.com/a.png}`,
    String.raw`\htmlClass{fixed}{x}`,
    String.raw`\htmlId{composer}{x}`,
    String.raw`\htmlStyle{position: fixed}{x}`,
    String.raw`\htmlData{live=1}{x}`,
  ])("are off, so %j shows as source", (tex) => {
    const container = renderMarkdown(`$${tex}$`);

    expect(container.querySelector("p code")?.textContent).toBe(tex);
    expect(
      container.querySelector(`a, img, [href], [src], [id], .katex, ${RED}`),
    ).toBeNull();
  });
});

describe("a dollar sign", () => {
  it.each([
    "It costs $5 and $10",
    "Between $5-$10 a month",
    "Pay $ 5 now or 10 $ later",
    "From US$ 20 to US$ 30",
    "It was $5, now it is $ 4",
    "$x $ has a space before the closing one",
    "$ x$ has a space after the opening one",
    "$x$2 has a digit after the closing one",
    "$x$٢ has an Arabic digit after the closing one",
    "$x\n$ closes on the next line",
    "A lone $ sign",
  ])("stays text in %j", (text) => {
    const container = renderMarkdown(text);

    expect(formulasOf(container)).toEqual([]);
    expect(container.textContent).toBe(text);
  });

  it.each([
    ["$x$", ["x"]],
    ["So $x = 3$ and $x = -1$.", ["x = 3", "x = -1"]],
    ["(where $n$-th)", ["n"]],
    ["It costs $5, and $x$ is unknown", ["x"]],
    ["Pay $10 for $n$ of them", ["n"]],
    ["سعر $x$ هنا", ["x"]],
  ])("opens math in %j", (text, formulas) => {
    expect(formulasOf(renderMarkdown(text))).toEqual(formulas);
  });

  it("is only a dollar sign when escaped or in code", () => {
    const container = renderMarkdown("\\$x\\$ and `$y$`");

    expect(formulasOf(container)).toEqual([]);
    expect(container.textContent).toBe("$x$ and $y$");
  });
});

describe("math in the Live block", () => {
  // Repair closes the bold only if it saw the math end where the renderer does.
  it.each([
    ["Take $5 + *x$ and **b", ["5 + *x"]],
    ["Take $$$a_*$$$ and **b", ["a_*"]],
    ["It is $x or $ y, and **b", []],
  ])("ends where Repair thinks it does in %j", (text, formulas) => {
    const { container } = render(<Markdown text={text} isStreaming />);

    expect(formulasOf(container)).toEqual(formulas);
    expect(container.querySelector("strong")?.textContent).toBe("b");
  });

  it.each([
    "Take $x^2 + ",
    "$$x^2 + ",
    "$$\nx^2 + \\frac{1}",
    "```math",
    // This much could be drawn, and would turn back into source as it grows.
    "```math\nx^2",
    "~~~ math\nx^2 + \\frac{1}",
    "```math\nx^2\n``",
  ])("is plain text until it's finished: %j", (text) => {
    const { container } = render(<Markdown text={text} isStreaming />);

    expect(container.querySelector(".katex, code")).toBeNull();
    expect(container.textContent).toBe(text.trimEnd());
  });

  it("is drawn as soon as its `math` fence closes", () => {
    const { container } = render(
      <Markdown text={"```math\nx = 1\n```"} isStreaming />,
    );

    expect(formulasOf(container)).toEqual(["x = 1"]);
  });
});
