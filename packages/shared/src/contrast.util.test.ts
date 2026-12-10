import { describe, expect, it } from "vitest";

import {
  formatContrastRatio,
  getContrastRating,
  getContrastRatio,
  getRelativeLuminance,
} from "./contrast.util";

describe("contrast.util", () => {
  it("computes relative luminance for black, white, and primary sRGB channels", () => {
    expect(getRelativeLuminance("#000000")).toBeCloseTo(0, 5);
    expect(getRelativeLuminance("#ffffff")).toBeCloseTo(1, 5);
    expect(getRelativeLuminance("#ff0000")).toBeCloseTo(0.2126, 4);
    expect(getRelativeLuminance("#00ff00")).toBeCloseTo(0.7152, 4);
    expect(getRelativeLuminance("#0000ff")).toBeCloseTo(0.0722, 4);
  });

  it("supports 3-digit shorthand hex values", () => {
    expect(getContrastRatio("#000", "#fff")).toBeCloseTo(21, 2);
  });

  it("computes symmetric WCAG 2.1 contrast ratios", () => {
    expect(getContrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 2);
    expect(getContrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 2);
    expect(getContrastRatio("#0062bf", "#0062bf")).toBeCloseTo(1, 5);
    // WCAG AA reference gray (#767676 on #ffffff is 4.54:1).
    expect(getContrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });

  it("classifies WCAG contrast ratings at standard thresholds", () => {
    expect(getContrastRating(7.0)).toBe("AAA");
    expect(getContrastRating(4.5)).toBe("AA");
    expect(getContrastRating(3.0)).toBe("AA-large");
    expect(getContrastRating(2.99)).toBe("fail");
  });

  it("formats contrast ratios to two decimal places", () => {
    expect(formatContrastRatio(21)).toBe("21.00:1");
    expect(formatContrastRatio(4.542)).toBe("4.54:1");
  });

  it("throws on invalid hex strings", () => {
    expect(() => getRelativeLuminance("not-a-color")).toThrow();
    expect(() => getRelativeLuminance("#12345")).toThrow();
  });
});
