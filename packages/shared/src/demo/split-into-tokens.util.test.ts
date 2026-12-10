import { describe, expect, it } from "vitest";

import { splitIntoTokens } from "./split-into-tokens.util";

describe("splitIntoTokens", () => {
  it("gives whole words, with long ones cut up, and loses nothing", () => {
    expect(splitIntoTokens("A streaming answer.\n\nمرحبًا ")).toEqual([
      "A",
      " stream",
      "ing",
      " answer",
      ".",
      "\n\nمرحبًا",
      " ",
    ]);
  });

  it("gives none for no text", () => {
    expect(splitIntoTokens("")).toEqual([]);
  });
});
