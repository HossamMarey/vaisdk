import { FRAME_MS } from "../constants/bench.const";

/**
 * How many frames at 60 a second were missed, from the time each frame that did
 * arrive started.
 */
export const countDroppedFrames = (frameTimes: readonly number[]): number =>
  frameTimes.reduce((dropped, time, index) => {
    const previous = frameTimes[index - 1];

    if (previous === undefined) {
      return dropped;
    }
    // A frame is a little early or late all the time, so gaps are rounded.
    return dropped + Math.max(0, Math.round((time - previous) / FRAME_MS) - 1);
  }, 0);
