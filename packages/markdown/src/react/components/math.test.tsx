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
    container.querySelectorAll(
      "math annotation[encoding='application/x-tex']",
    ),
    (annotation) => annotation.textContent?.trim(),
  );

describe("math", () => {
  it("draws inline math as a formula", () => {
    const container = renderMarkdown("Solve $ax^2 + c = 0$ now");

    expect(formulasOf(container)).toEqual(["ax^2 + c = 0"]);
    expect(container.textContent).not.toContain("$");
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
