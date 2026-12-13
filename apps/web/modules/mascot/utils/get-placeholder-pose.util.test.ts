import { describe, expect, it } from "vitest";

import type { MascotInputValues } from "../types/mascot-signals.types";
import { getPlaceholderPose, STILL_POSE } from "./get-placeholder-pose.util";

const AT_REST: MascotInputValues = {
  isFocused: false,
  isEmpty: true,
  isTyping: false,
  typingPace: 0,
  direction: 0,
  caretX: 0.5,
  isSearching: false,
  isStreaming: false,
  hasError: false,
  isStopped: false,
  isHero: false,
};

const pose = (changes: Partial<MascotInputValues>, isAsleep = false) =>
  getPlaceholderPose({ ...AT_REST, ...changes }, isAsleep);

describe("the placeholder's pose", () => {
  it("turns its head to the screen's right for Arabic and left for English", () => {
    expect(pose({ direction: 1 }).headX).toBeGreaterThan(0);
    expect(pose({ direction: 0 }).headX).toBeLessThan(0);
  });

  it("follows the caret across with its eyes, whatever the body does", () => {
    for (const body of [{}, { isTyping: true }, { isStreaming: true }]) {
      expect(pose({ ...body, caretX: 0 }).eyesX).toBeLessThan(0);
      expect(pose({ ...body, caretX: 0.5 }).eyesX).toBe(0);
      expect(pose({ ...body, caretX: 1 }).eyesX).toBeGreaterThan(0);
    }
  });

  it("is livelier the faster the person types", () => {
    const slow = pose({ isTyping: true, typingPace: 0.2 });
    const fast = pose({ isTyping: true, typingPace: 1 });

    expect(fast.bob).toBeGreaterThan(slow.bob);
    expect(fast.bobSpeed).toBeGreaterThan(slow.bobSpeed);
  });

  it("falls asleep, eyes shut, only while idle", () => {
    expect(pose({}, true)).toMatchObject({ name: "asleep" });
    expect(pose({}, true).eyesOpen).toBeLessThan(0.2);
    expect(pose({ isFocused: true }, true)).toMatchObject({ name: "awake" });
    expect(pose({}, false)).toMatchObject({ name: "idle", eyesOpen: 1 });
  });

  it("droops a little when sad, and lifts its head when thinking", () => {
    const awake = pose({ isFocused: true });
    const sad = pose({ hasError: true });
    const thoughtful = pose({ isFocused: true, isEmpty: false });

    expect(sad.headY).toBeGreaterThan(awake.headY);
    expect(sad.crest).toBeLessThan(awake.crest);
    expect(thoughtful.tilt).not.toBe(awake.tilt);
  });

  it("looks around while searching and reads while an Answer streams", () => {
    expect(pose({ isSearching: true, isStreaming: true }).motion).toBe(
      "look-around",
    );
    expect(pose({ isStreaming: true }).motion).toBe("read");
    // It nods as it reads.
    expect(pose({ isStreaming: true }).bob).toBeGreaterThan(0);
    expect(pose({ isFocused: true }).motion).toBe("blink");
    expect(pose({}, true).motion).toBe("none");
  });

  it("has a still pose that is complete and calm", () => {
    expect(STILL_POSE).toMatchObject({
      name: "still",
      eyesOpen: 1,
      motion: "none",
      bob: 0,
      headX: 0,
      headY: 0,
      tilt: 0,
    });
  });
});
