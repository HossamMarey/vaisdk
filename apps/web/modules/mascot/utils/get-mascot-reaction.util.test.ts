import { describe, expect, it } from "vitest";

import { INITIAL_MASCOT_VALUES } from "../constants/mascot.const";
import { getMascotReaction } from "./get-mascot-reaction.util";

/** Everything that would call for a reaction, all at once. */
const EVERYTHING = {
  isSearching: true,
  isStreaming: true,
  isTyping: true,
  isFocused: true,
  isEmpty: false,
  hasError: true,
  isStopped: true,
};

describe("the body's reaction", () => {
  // The order under "When several are true" in docs/mascot-contract.md.
  it.each([
    ["searching", {}],
    ["streaming", { isSearching: false }],
    ["typing", { isSearching: false, isStreaming: false }],
    ["thoughtful", { isSearching: false, isStreaming: false, isTyping: false }],
    [
      "sad",
      {
        isSearching: false,
        isStreaming: false,
        isTyping: false,
        isEmpty: true,
      },
    ],
    [
      "awake",
      {
        isSearching: false,
        isStreaming: false,
        isTyping: false,
        isEmpty: true,
        hasError: false,
        isStopped: false,
      },
    ],
    [
      "idle",
      {
        isSearching: false,
        isStreaming: false,
        isTyping: false,
        isEmpty: true,
        hasError: false,
        isStopped: false,
        isFocused: false,
      },
    ],
  ])("is %s", (reaction, changes) => {
    expect(getMascotReaction({ ...EVERYTHING, ...changes })).toBe(reaction);
  });

  it("is a little sad for an error alone or a Stop alone", () => {
    expect(
      getMascotReaction({ ...INITIAL_MASCOT_VALUES, hasError: true }),
    ).toBe("sad");
    expect(
      getMascotReaction({ ...INITIAL_MASCOT_VALUES, isStopped: true }),
    ).toBe("sad");
  });
});
