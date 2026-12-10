import { describe, expect, it } from "vitest";

import { LONG_ANSWER, SCRIPTED_ANSWERS } from "@sahm/shared/demo";

import { chartSpecSchema, parseChartSpec } from "../index";

const VALID_BAR = {
  type: "bar",
  xKey: "year",
  series: [{ key: "population", label: "Population (millions)" }],
  data: [
    { year: "2020", population: 102 },
    { year: "2025", population: 118.4 },
  ],
};

const VALID_LINE = {
  type: "line",
  xKey: "tokens",
  series: [
    { key: "naive", label: "Whole answer" },
    { key: "memo", label: "Last block" },
  ],
  data: [
    { tokens: 500, naive: 0.5, memo: 0.1 },
    { tokens: 1000, naive: 2.0, memo: 0.2 },
  ],
};

const CHART_FENCE = /```chart\s*\n([\s\S]*?)```/g;

const extractChartBlocks = (text: string): string[] =>
  Array.from(text.matchAll(CHART_FENCE), (match) => (match[1] ?? "").trim());

describe("chartSpecSchema", () => {
  it("accepts valid bar and line specs", () => {
    expect(chartSpecSchema.safeParse(VALID_BAR).success).toBe(true);
    expect(chartSpecSchema.safeParse(VALID_LINE).success).toBe(true);
  });

  it("rejects unsupported chart types", () => {
    expect(
      chartSpecSchema.safeParse({ ...VALID_BAR, type: "pie" }).success,
    ).toBe(false);
    expect(
      chartSpecSchema.safeParse({ ...VALID_BAR, type: "area" }).success,
    ).toBe(false);
  });

  it("rejects empty xKey, empty series, or empty data", () => {
    expect(chartSpecSchema.safeParse({ ...VALID_BAR, xKey: "" }).success).toBe(
      false,
    );
    expect(chartSpecSchema.safeParse({ ...VALID_BAR, series: [] }).success).toBe(
      false,
    );
    expect(chartSpecSchema.safeParse({ ...VALID_BAR, data: [] }).success).toBe(
      false,
    );
  });

  it("rejects series entries with blank key or label", () => {
    expect(
      chartSpecSchema.safeParse({
        ...VALID_BAR,
        series: [{ key: "", label: "Population" }],
      }).success,
    ).toBe(false);
    expect(
      chartSpecSchema.safeParse({
        ...VALID_BAR,
        series: [{ key: "population", label: "" }],
      }).success,
    ).toBe(false);
  });

  it("rejects rows missing xKey or with non-primitive xKey", () => {
    expect(
      chartSpecSchema.safeParse({
        ...VALID_BAR,
        data: [{ population: 102 }],
      }).success,
    ).toBe(false);
    expect(
      chartSpecSchema.safeParse({
        ...VALID_BAR,
        data: [{ year: null, population: 102 }],
      }).success,
    ).toBe(false);
    expect(
      chartSpecSchema.safeParse({
        ...VALID_BAR,
        data: [{ year: { y: 2020 }, population: 102 }],
      }).success,
    ).toBe(false);
  });

  it("rejects rows where a series value is missing or not a finite number", () => {
    expect(
      chartSpecSchema.safeParse({
        ...VALID_BAR,
        data: [{ year: "2020" }],
      }).success,
    ).toBe(false);
    expect(
      chartSpecSchema.safeParse({
        ...VALID_BAR,
        data: [{ year: "2020", population: "102" }],
      }).success,
    ).toBe(false);
    expect(
      chartSpecSchema.safeParse({
        ...VALID_BAR,
        data: [{ year: "2020", population: Number.NaN }],
      }).success,
    ).toBe(false);
    expect(
      chartSpecSchema.safeParse({
        ...VALID_BAR,
        data: [{ year: "2020", population: Number.POSITIVE_INFINITY }],
      }).success,
    ).toBe(false);
  });

  it("accepts every chart in the Scripted answers and the long answer", () => {
    const chartBlocks = [...SCRIPTED_ANSWERS, LONG_ANSWER].flatMap((answer) =>
      answer.steps.flatMap((step) =>
        step.type === "text" ? extractChartBlocks(step.text) : [],
      ),
    );

    expect(chartBlocks.length).toBeGreaterThanOrEqual(2);
    for (const block of chartBlocks) {
      expect(parseChartSpec(block)).not.toBeNull();
    }
  });

  it("returns null from parseChartSpec for malformed JSON or invalid spec", () => {
    expect(parseChartSpec("{not json")).toBeNull();
    expect(parseChartSpec('{"type": "pie"}')).toBeNull();
    expect(parseChartSpec("")).toBeNull();
  });
});
