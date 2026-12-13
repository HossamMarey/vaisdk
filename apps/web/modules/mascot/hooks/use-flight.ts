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

/** How the box moves between slots. See `MascotStage`. */
export type FlightTravel = {
  /** The element that holds the box, once the box is drawn. */
  holder: HTMLElement | null;
  slot: HTMLElement | null;
  departedRef: RefObject<DOMRect | null>;
};

interface FlightOrigin {
  rect: DOMRect | undefined;
  placement: MascotPlacement;
}

const AT_REST = { x: 0, y: 0, scale: 1 };

const measure = (box: HTMLElement): DOMRect | undefined => {
  const rect = box.getBoundingClientRect();

  return rect.width > 0 && rect.height > 0 ? rect : undefined;
};

/**
 * Moves the box into its slot, and flies it across on each `flip` while
 * perched, and between the empty Conversation hero and the composer perch when
 * its placement changes. `motion`'s `layout` would do this too, but it measures
 * at load, which the page's first paint pays for.
 */
export const useFlight = (
  signals: MascotSignals,
  isStill: boolean,
  placement: MascotPlacement = "perched",
  travel?: FlightTravel,
): UseFlightResult => {
  const ref = useRef<HTMLDivElement>(null);
  const controls = useAnimationControls();
  /** Where the box was, and as what, before this change. */
  const originRef = useRef<FlightOrigin>(undefined);
  const holder = travel?.holder;
  const slot = travel?.slot;
  const departedRef = travel?.departedRef;

  useLayoutEffect(() => {
    // Into its slot first, so it's measured where it is to stand.
    if (holder && slot && holder.parentNode !== slot) {
      slot.append(holder);
    }
    const box = ref.current;
    const previous = originRef.current;
    const departed = departedRef?.current;
    originRef.current = undefined;
    if (departedRef) {
      departedRef.current = null;
    }

    // Less motion asked for, or mid-flight: stop, and be at its place.
    if (isStill) {
      controls.stop();
      controls.set(AT_REST);
      return;
    }

    if (previous && previous.placement !== placement && box) {
      // Its slot may be gone, and what it measured with it.
      const from = departed ?? previous.rect;
      const target = measure(box);

      if (from && target) {
        controls.set({
          x: from.left + from.width / 2 - (target.left + target.width / 2),
          y: from.top + from.height / 2 - (target.top + target.height / 2),
          scale: from.width / target.width,
        });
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

      if (box) {
        originRef.current = { rect: measure(box), placement };
      }
    };
  }, [signals, isStill, placement, controls, holder, slot, departedRef]);

  return { ref, controls };
};
