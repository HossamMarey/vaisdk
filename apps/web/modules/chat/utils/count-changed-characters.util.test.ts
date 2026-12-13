import { describe, expect, it } from "vitest";

import { countChangedCharacters } from "./count-changed-characters.util";

describe("counting what an edit changed", () => {
  it.each([
    ["a typed character", "he", "hel", 1],
    ["a paste", "hi", "hi there", 6],
    ["a paste over a selection", "say abc now", "say wonderful now", 9],
    ["a deletion", "hello", "hel", 2],
    ["an input method replacing its own word", "ni", "你", 2],
    ["a word changed by autocorrect", "teh end", "the end", 2],
    ["nothing", "same", "same", 0],
  ])("counts %s", (_, before, after, count) => {
    expect(countChangedCharacters(before, after)).toBe(count);
  });
});
