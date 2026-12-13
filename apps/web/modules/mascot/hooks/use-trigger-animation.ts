import { type TargetAndTransition, useAnimationControls } from "motion/react";
import { useEffect } from "react";

import { AT_REST } from "../constants/placeholder-mascot.const";

/**
 * Plays `shot` on a layer each time a trigger fires, over whatever else the
 * drawing is doing. Give what it returns to the layer's `animate`. `count` is
 * how often it has fired, and `shot` must be a constant.
 */
export const useTriggerAnimation = (
  count: number,
  isStill: boolean,
  shot: TargetAndTransition,
): ReturnType<typeof useAnimationControls> => {
  const controls = useAnimationControls();

  useEffect(() => {
    // Less motion asked for mid-way: stop, and go to rest.
    if (isStill) {
      controls.stop();
      controls.set(AT_REST);
      return;
    }
    if (count > 0) {
      void controls.start(shot);
    }
  }, [count, isStill, shot, controls]);

  return controls;
};
