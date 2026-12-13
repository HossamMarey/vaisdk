import { useAnimationControls } from "motion/react";
import { type RefObject, useLayoutEffect, useRef } from "react";

import { motionTokens } from "@sahm/brand/motion";

import type { MascotSignals } from "../services/mascot-signals.interface";
import type { MascotPlacement } from "../types/mascot-signals.types";

export type UseFlightResult = {
  ref: RefObject<HTMLDivElement | null>;
  /** Give it to the box's `animate`. */
  controls: ReturnType<typeof useAnimationControls>;
};

interface FlightOrigin {
  rect: DOMRect;
  placement: MascotPlacement;
}

/**
 * Last known box per `MascotSignals`, kept only across a single React commit
 * so a handoff between hero and composer perch can fly from where it left off.
 */
const originBySignals = new WeakMap<MascotSignals, FlightOrigin>();

const AT_REST = { x: 0, y: 0, scale: 1 };

/**
 * Flies the box across on each `flip` while perched, and between the empty
 * Conversation hero and the composer perch when its placement changes.
 * `motion`'s `layout` would do this too, but it measures at load, which the
 * page's first paint pays for.
 */
export const useFlight = (
  signals: MascotSignals,
  isStill: boolean,
  placement: MascotPlacement = "perched",
): UseFlightResult => {
  const ref = useRef<HTMLDivElement>(null);
  const controls = useAnimationControls();

  useLayoutEffect(() => {
    const box = ref.current;
    const previous = originBySignals.get(signals);
    originBySignals.delete(signals);

    // Less motion asked for, or mid-flight: stop, and be at its place.
    if (isStill) {
      controls.stop();
      controls.set(AT_REST);
      return;
    }

    if (previous && previous.placement !== placement && box) {
      const target = box.getBoundingClientRect();

      if (target.width > 0 && target.height > 0) {
        const dx =
          previous.rect.left +
          previous.rect.width / 2 -
          (target.left + target.width / 2);
        const dy =
          previous.rect.top +
          previous.rect.height / 2 -
          (target.top + target.height / 2);
        const scale = previous.rect.width / target.width;

        controls.set({ x: dx, y: dy, scale });
        void controls.start({
          ...AT_REST,
          transition: motionTokens.springs.flight,
        });
      }
    }

    const unsubscribe =
      placement === "perched"
        ? signals.subscribe((name) => {
            const currentBox = ref.current;
            const frame = currentBox?.offsetParent;

            if (name !== "flip" || !currentBox || !frame) {
              return;
            }
            // How far left of the mirror of its place it now is.
            const across =
              frame.clientWidth -
              currentBox.offsetWidth -
              2 * currentBox.offsetLeft;

            controls.set({ x: across });
            void controls.start({
              x: 0,
              transition: motionTokens.springs.flight,
            });
          })
        : undefined;

    return () => {
      unsubscribe?.();

      if (!box) {
        return;
      }

      const rect = box.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const entry: FlightOrigin = { rect, placement };
        originBySignals.set(signals, entry);
        // Only a same-commit mount consumes this origin; stale entries expire.
        queueMicrotask(() => {
          if (originBySignals.get(signals) === entry) {
            originBySignals.delete(signals);
          }
        });
      }
    };
  }, [signals, isStill, placement, controls]);

  return { ref, controls };
};
