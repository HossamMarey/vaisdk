"use client";

import {
  motion,
  type TargetAndTransition,
  type Transition,
} from "motion/react";

import { motionTokens } from "@sahm/brand/motion";

import { useHasDozedOff } from "../hooks/use-has-dozed-off";
import { useMascotInputs } from "../hooks/use-mascot-inputs";
import type { MascotRenderer } from "../types/mascot-renderer.interface";
import { getMascotReaction } from "../utils/get-mascot-reaction.util";
import {
  getPlaceholderPose,
  type PlaceholderPose,
  STILL_POSE,
} from "../utils/get-placeholder-pose.util";

const { durations, easings, springs } = motionTokens;

const INSTANT: Transition = { duration: 0 };

const FOREVER = Number.POSITIVE_INFINITY;

/** The eyes: blinking now and then, sweeping the room, or reading a line. */
const getEyeLoop = (pose: PlaceholderPose) => {
  const transition: Transition = {
    duration: durations.loop,
    repeat: FOREVER,
    ease: easings.standard,
  };

  switch (pose.motion) {
    case "blink":
      return {
        animate: { scaleY: [1, SHUT, 1] },
        transition: {
          duration: durations.micro,
          repeat: FOREVER,
          repeatDelay: durations.loop * 2,
        },
      };
    case "look-around":
      return { animate: { x: [-2, 2, -2] }, transition };
    case "read":
      return { animate: { x: [-1.5, 1.5, -1.5] }, transition };
    case "none":
      return { animate: { x: 0, scaleY: 1 }, transition: INSTANT };
  }
};

const SHUT = 0.1;

/**
 * A stand-in for the drawn Mascot: a few shapes moved by `motion`, on the
 * contract's inputs. The Rive renderer replaces it.
 */
export const PlaceholderMascot: MascotRenderer = ({ signals, isStill }) => {
  const { inputs, fired } = useMascotInputs(signals);
  const isAsleep = useHasDozedOff(getMascotReaction(inputs) === "idle");
  const pose = isStill ? STILL_POSE : getPlaceholderPose(inputs, isAsleep);
  const eyeLoop = getEyeLoop(pose);
  const settle = (transition: Transition) => (isStill ? INSTANT : transition);
  // A loop needs somewhere to go: with no bob, it stays where it is.
  const bob: TargetAndTransition =
    pose.bob === 0
      ? { transform: "translateY(0px)" }
      : {
          transform: [
            "translateY(0px)",
            `translateY(-${pose.bob}px)`,
            "translateY(0px)",
          ],
        };

  return (
    <motion.div
      data-mascot-drawing=""
      data-mascot-pose={pose.name}
      className="size-full"
      initial={false}
      animate={bob}
      transition={settle(
        pose.bob === 0
          ? springs.snappy
          : {
              duration: durations.loop / pose.bobSpeed,
              repeat: FOREVER,
              ease: easings.standard,
            },
      )}
    >
      {/* Flipping, it takes off and lands: the box does the going across. */}
      <motion.svg
        key={fired.flip}
        viewBox="0 0 56 56"
        className="size-full overflow-visible"
        initial={false}
        animate={fired.flip > 0 && !isStill ? { y: [0, -12, 0] } : { y: 0 }}
        transition={settle({ duration: durations.hero, ease: easings.enter })}
      >
        {/* The legs, standing on the composer's edge. */}
        <path
          d="M24 48v7M32 48v7M21 55h6M29 55h6"
          className="fill-none stroke-on-surface-muted"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <ellipse
          cx="28"
          cy="40"
          rx="13"
          ry="11"
          className="fill-surface-elevated stroke-on-surface-muted"
          strokeWidth="1.5"
        />
        {/* The wing. */}
        <path
          d="M20 38q7 9 15 3"
          className="fill-none stroke-on-surface-muted"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* The arrow (سهم), shot upward on send and back by the end. */}
        <motion.g
          key={fired.send}
          initial={false}
          animate={
            fired.send > 0 && !isStill
              ? { y: [0, -36, 6, 0], opacity: [1, 0, 0, 1] }
              : { y: 0, opacity: 1 }
          }
          transition={settle({
            duration: durations.enter * 2,
            ease: easings.enter,
          })}
        >
          <path
            d="M45 48V27M42 31l3-5 3 5"
            className="fill-none stroke-primary"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.g>
        <motion.g
          initial={false}
          animate={{ x: pose.headX, y: pose.headY, rotate: pose.tilt }}
          transition={settle(springs.gentle)}
        >
          <motion.g
            initial={false}
            animate={{ scaleY: pose.crest }}
            transition={settle(springs.gentle)}
            style={{ originY: 1 }}
          >
            {/* The hoopoe's crest: a fan of three feathers. */}
            <path
              d="M28 15q-4-6 0-12q4 6 0 12M26 15q-8-2-9-10q8 1 9 10M30 15q8-2 9-10q-8 1-9 10"
              className="fill-surface-elevated stroke-on-surface-muted"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </motion.g>
          <circle
            cx="28"
            cy="24"
            r="11"
            className="fill-surface-elevated stroke-on-surface-muted"
            strokeWidth="1.5"
          />
          <motion.g
            initial={false}
            animate={{ scaleY: pose.eyesOpen }}
            transition={settle(springs.snappy)}
          >
            <motion.g
              initial={false}
              animate={isStill ? { x: 0, scaleY: 1 } : eyeLoop.animate}
              transition={settle(eyeLoop.transition)}
            >
              <motion.g
                initial={false}
                animate={{ x: pose.eyesX, y: pose.eyesY }}
                transition={settle(springs.snappy)}
              >
                <circle cx="24" cy="22" r="2" className="fill-on-surface" />
                <circle cx="32" cy="22" r="2" className="fill-on-surface" />
              </motion.g>
            </motion.g>
          </motion.g>
          {/* The beak. */}
          <path d="M25.5 27h5L28 32z" className="fill-on-surface-muted" />
        </motion.g>
      </motion.svg>
    </motion.div>
  );
};
