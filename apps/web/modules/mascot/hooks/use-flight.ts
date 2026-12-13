import { useAnimationControls } from "motion/react";
import { type RefObject, useLayoutEffect, useRef } from "react";

import { motionTokens } from "@sahm/brand/motion";

import type { MascotSignals } from "../services/mascot-signals.interface";

export type UseFlightResult = {
  ref: RefObject<HTMLDivElement | null>;
  /** Give it to the box's `animate`. */
  controls: ReturnType<typeof useAnimationControls>;
};

/**
 * Flies the box across on each `flip`. A UI locale switch mirrors the page, so
 * the box is already at the other end by then: it starts from the mirror of
 * where it is and comes in. `motion`'s `layout` would do this too, but it
 * measures at load, which the page's first paint pays for.
 */
export const useFlight = (
  signals: MascotSignals,
  isStill: boolean,
): UseFlightResult => {
  const ref = useRef<HTMLDivElement>(null);
  const controls = useAnimationControls();

  useLayoutEffect(() => {
    // Less motion asked for mid-flight: stop, and be at its place.
    if (isStill) {
      controls.stop();
      controls.set({ x: 0 });
      return;
    }

    return signals.subscribe((name) => {
      const box = ref.current;
      const frame = box?.offsetParent;

      if (name !== "flip" || !box || !frame) {
        return;
      }
      // How far left of the mirror of its place it now is.
      const across = frame.clientWidth - box.offsetWidth - 2 * box.offsetLeft;

      controls.set({ x: across });
      void controls.start({ x: 0, transition: motionTokens.springs.flight });
    });
  }, [signals, isStill, controls]);

  return { ref, controls };
};
