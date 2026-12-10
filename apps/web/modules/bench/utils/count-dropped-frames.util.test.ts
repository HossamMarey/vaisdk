import { describe, expect, it } from "vitest";

import { countDroppedFrames } from "./count-dropped-frames.util";

describe("countDroppedFrames", () => {
  it("counts none while a frame arrives every 60th of a second", () => {
    expect(countDroppedFrames([0, 16.7, 33.3, 50.1, 66.6])).toBe(0);
  });

  it("counts the frames that didn't fit in a long gap", () => {
    // Gaps of two, six and one frames: one and five were missed.
    expect(countDroppedFrames([0, 33.4, 133.4, 150])).toBe(6);
  });

  it("counts none on a screen faster than 60 frames a second", () => {
    expect(countDroppedFrames([0, 6.9, 13.9, 20.8])).toBe(0);
  });
});
