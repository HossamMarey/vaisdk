// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HOP } from "../constants/placeholder-mascot.const";
import { useTriggerAnimation } from "./use-trigger-animation";

afterEach(cleanup);

const renderTrigger = () => {
  const hook = renderHook(
    ({ count, isStill }) => useTriggerAnimation(count, isStill, HOP),
    { initialProps: { count: 0, isStill: false } },
  );

  return { ...hook, start: vi.spyOn(hook.result.current, "start") };
};

describe("useTriggerAnimation", () => {
  it("plays the shot each time the trigger fires", () => {
    const { rerender, start } = renderTrigger();
    expect(start).not.toHaveBeenCalled();

    rerender({ count: 1, isStill: false });
    rerender({ count: 2, isStill: false });

    expect(start).toHaveBeenCalledTimes(2);
  });

  it("doesn't replay an old trigger when less motion is turned off", () => {
    const { rerender, start } = renderTrigger();
    rerender({ count: 1, isStill: false });

    rerender({ count: 1, isStill: true });
    rerender({ count: 1, isStill: false });
    // One that fired while still is old news too.
    rerender({ count: 1, isStill: true });
    rerender({ count: 2, isStill: true });
    rerender({ count: 2, isStill: false });
    expect(start).toHaveBeenCalledTimes(1);

    rerender({ count: 3, isStill: false });
    expect(start).toHaveBeenCalledTimes(2);
  });
});
