import { describe, expect, it } from "vitest";

import { LONG_ANSWER } from "./long-answer.const";
import { scriptedAnswerSchema } from "./scripted-answer.schema";
import { SCRIPTED_ANSWERS } from "./scripted-answers.const";

describe("Scripted answers", () => {
  it.each(SCRIPTED_ANSWERS.map((answer) => [answer.id, answer] as const))(
    "%s is well formed",
    (_, answer) => {
      expect(scriptedAnswerSchema.safeParse(answer).error).toBeUndefined();
    },
  );

  it.each(["id", "prompt"] as const)("each have their own %s", (field) => {
    const values = SCRIPTED_ANSWERS.map((answer) => answer[field]);

    expect(new Set(values).size).toBe(values.length);
  });
});

describe("the long Scripted answer", () => {
  it("is well formed", () => {
    expect(scriptedAnswerSchema.safeParse(LONG_ANSWER).error).toBeUndefined();
  });

  it("is about 3,000 tokens long, at some 4 characters a token", () => {
    const length = LONG_ANSWER.steps.reduce(
      (total, step) => total + step.text.length,
      0,
    );

    expect(length / 4).toBeGreaterThan(2700);
    expect(length / 4).toBeLessThan(3300);
  });
});

const answer = {
  id: "sample",
  language: "en",
  prompt: "Show a sample",
  keywords: ["sample"],
  steps: [{ type: "text", text: "A sample." }],
};

const search = {
  type: "tool-call",
  toolName: "webSearch",
  input: { query: "sample" },
};

const source = {
  title: "A page",
  url: "https://example.com",
  snippet: "Text.",
};

describe("a malformed Scripted answer", () => {
  it.each([
    ["has no steps", { steps: [] }],
    ["has no keywords", { keywords: [] }],
    ["has a blank prompt", { prompt: " " }],
    ["has a blank text step", { steps: [{ type: "text", text: "\n" }] }],
    ["misspells a field", { keyword: ["sample"] }],
    ["has a Tool call with no outcome", { steps: [search] }],
    [
      "has a Tool call with both a result and an error",
      { steps: [{ ...search, result: { sources: [] }, error: "Failed." }] },
    ],
    [
      "has a Source that isn't a web page",
      {
        steps: [
          {
            ...search,
            result: { sources: [{ ...source, url: "javascript:alert(1)" }] },
          },
        ],
      },
    ],
  ])("is rejected when it %s", (_, change) => {
    expect(
      scriptedAnswerSchema.safeParse({ ...answer, ...change }).success,
    ).toBe(false);
  });
});
