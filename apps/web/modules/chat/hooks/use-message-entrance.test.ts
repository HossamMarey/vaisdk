// @vitest-environment jsdom
/** Only Messages that arrive after the Conversation opens animate in, and never twice. */
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useMessageEntrance } from "./use-message-entrance";

afterEach(cleanup);

describe("useMessageEntrance", () => {
  it("does not animate Messages already present when a saved Conversation opens", () => {
    const openedWith = ["u1", "a1", "u2", "a2"];
    const { result } = renderHook(
      ({ ids }) => useMessageEntrance(ids, openedWith),
      { initialProps: { ids: openedWith } },
    );

    expect(result.current("u1")).toBe(false);
    expect(result.current("a1")).toBe(false);
    expect(result.current("u2")).toBe(false);
    expect(result.current("a2")).toBe(false);
  });

  it("animates a Message that is already there when the list first mounts", () => {
    // Asked while rendering, as a row is: the effect marks it seen afterwards.
    const { result } = renderHook(() => useMessageEntrance(["u1"], [])("u1"));

    expect(result.current).toBe(true);
  });

  it("animates a newly arrived Message once, and not again on subsequent renders", () => {
    const seenDuringRender: Record<string, boolean[]> = {};
    const { rerender } = renderHook(
      ({ ids }) => {
        const shouldAnimate = useMessageEntrance(ids, []);

        for (const id of ids) {
          seenDuringRender[id] ??= [];
          seenDuringRender[id].push(shouldAnimate(id));
        }

        return shouldAnimate;
      },
      { initialProps: { ids: [] as string[] } },
    );

    // User sends a new Message.
    rerender({ ids: ["u1"] });
    expect(seenDuringRender.u1).toEqual([true]);

    // Answer arrives; u1 is already seen, a1 is newly arrived.
    rerender({ ids: ["u1", "a1"] });
    expect(seenDuringRender.u1).toEqual([true, false]);
    expect(seenDuringRender.a1).toEqual([true]);

    // Re-rendering (or a virtualised row remounting) never replays either entrance.
    rerender({ ids: ["u1", "a1"] });
    expect(seenDuringRender.u1).toEqual([true, false, false]);
    expect(seenDuringRender.a1).toEqual([true, false]);
  });
});
