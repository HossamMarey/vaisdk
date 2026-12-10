import { describe, expect, it } from "vitest";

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
