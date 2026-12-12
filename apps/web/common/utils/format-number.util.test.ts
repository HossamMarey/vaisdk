import { describe, expect, it } from "vitest";

import { formatNumber } from "./format-number.util";

describe("formatNumber", () => {
  it.each([
    ["en" as const, 1234, "1,234"],
    ["ar" as const, 1234, "1,234"],
    ["ar" as const, 0, "0"],
    ["ar" as const, 100, "100"],
  ])("writes %s numbers with Western digits", (locale, value, expected) => {
    expect(formatNumber(value, locale)).toBe(expected);
  });

  it("takes the options of Intl.NumberFormat", () => {
    expect(formatNumber(2.456, "ar", { maximumFractionDigits: 1 })).toBe("2.5");
  });
});
