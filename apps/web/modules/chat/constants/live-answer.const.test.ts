import { describe, expect, it } from "vitest";

import { parseChartSpec } from "@sahm/markdown";

import { LIVE_SYSTEM_PROMPT } from "./live-answer.const";

describe("LIVE_SYSTEM_PROMPT", () => {
  it("contains a chart JSON example accepted by chartSpecSchema", () => {
    const match = /\{"type":[^\n]+\}/.exec(LIVE_SYSTEM_PROMPT);
    expect(match?.[0]).toBeDefined();

    const spec = parseChartSpec(match?.[0] ?? "");
    expect(spec).not.toBeNull();
    expect(spec?.type).toBe("bar");
  });
});
