import { describe, expect, it } from "vitest";

import { streamByFrame } from "./stream-by-frame.service";

/** Frames that arrive as soon as they're asked for, one every 20 ms. */
const countFrames = () => {
  let time = 0;

  return () => Promise.resolve((time += 20));
};

describe("streamByFrame", () => {
  it("shows the text once for each token, then once as finished", async () => {
    const shown: [string, boolean][] = [];

    const frameTimes = await streamByFrame({
      tokens: ["a", "b", "c", "d", "e", "f"],
      show: (text, isStreaming) => shown.push([text, isStreaming]),
      nextFrame: countFrames(),
      signal: new AbortController().signal,
    });

    expect(shown).toEqual([
      ["a", true],
      ["ab", true],
      ["abc", true],
      ["abcd", true],
      ["abcde", true],
      ["abcdef", true],
      ["abcdef", false],
    ]);
    // One to start from, one after each four tokens, one after finishing.
    expect(frameTimes).toEqual([20, 40, 60, 80]);
  });

  it("shows nothing more once it's stopped, and gives no result", async () => {
    const controller = new AbortController();
    const shown: string[] = [];

    const frameTimes = await streamByFrame({
      tokens: ["a", "b", "c"],
      show: (text) => {
        shown.push(text);
        controller.abort();
      },
      nextFrame: countFrames(),
      signal: controller.signal,
    });

    expect(shown).toEqual(["a"]);
    expect(frameTimes).toBeUndefined();
  });
});
