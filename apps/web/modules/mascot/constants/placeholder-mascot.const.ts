/** How the placeholder moves: every time and curve is a Motion token. */
import type { TargetAndTransition, Transition } from "motion/react";

import { motionTokens } from "@sahm/brand/motion";

import type { PlaceholderPose } from "../utils/get-placeholder-pose.util";

export const INSTANT: Transition = { duration: 0 };

/** Where a layer is when no one-shot is playing on it. */
export const AT_REST = { transform: "translateY(0px)", opacity: 1 };

/** The arrow leaves upward, and is back from below by the end. */
export const ARROW_SHOT: TargetAndTransition = {
  transform: [
    "translateY(0px)",
    "translateY(-36px)",
    "translateY(6px)",
    "translateY(0px)",
  ],
  opacity: [1, 0, 0, 1],
  transition: {
    duration: motionTokens.durations.enter * 2,
    ease: motionTokens.easings.enter,
  },
};

/** Taking off and landing. The box does the going across. */
export const HOP: TargetAndTransition = {
  transform: ["translateY(0px)", "translateY(-12px)", "translateY(0px)"],
  transition: {
    duration: motionTokens.durations.hero,
    ease: motionTokens.easings.enter,
  },
};

/**
 * What the eyes do over and over. These are whole `transform`s and `opacity`,
 * with no `repeatDelay`, so the browser runs them off the main thread.
 */
export const EYE_LOOPS: Record<
  PlaceholderPose["motion"],
  { animate: TargetAndTransition; transition: Transition }
> = {
  none: {
    animate: { transform: "translateX(0px) scaleY(1)" },
    transition: INSTANT,
  },
  // Open most of the way round, with one quick blink at the end.
  blink: {
    animate: {
      transform: [
        "translateX(0px) scaleY(1)",
        "translateX(0px) scaleY(1)",
        "translateX(0px) scaleY(0.1)",
        "translateX(0px) scaleY(1)",
      ],
    },
    transition: {
      duration: motionTokens.durations.loop * 2,
      times: [0, 0.9, 0.95, 1],
      repeat: Number.POSITIVE_INFINITY,
    },
  },
  "look-around": {
    animate: {
      transform: [
        "translateX(-2px) scaleY(1)",
        "translateX(2px) scaleY(1)",
        "translateX(-2px) scaleY(1)",
      ],
    },
    transition: {
      duration: motionTokens.durations.loop,
      ease: motionTokens.easings.standard,
      repeat: Number.POSITIVE_INFINITY,
    },
  },
  read: {
    animate: {
      transform: [
        "translateX(-1.5px) scaleY(1)",
        "translateX(1.5px) scaleY(1)",
        "translateX(-1.5px) scaleY(1)",
      ],
    },
    transition: {
      duration: motionTokens.durations.loop,
      ease: motionTokens.easings.standard,
      repeat: Number.POSITIVE_INFINITY,
    },
  },
};
