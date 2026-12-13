"use client";

import { motion, type Transition } from "motion/react";
import type { ReactNode } from "react";

import { motionTokens } from "@sahm/brand/motion";

import { useDocumentHidden } from "@/common/hooks/use-document-hidden";
import { cn } from "@/common/utils/cn.util";

import {
  ARROW_SHOT,
  EYE_LOOPS,
  HOP,
  INSTANT,
} from "../constants/placeholder-mascot.const";
import { useHasDozedOff } from "../hooks/use-has-dozed-off";
import { useMascotInputs } from "../hooks/use-mascot-inputs";
import { useTriggerAnimation } from "../hooks/use-trigger-animation";
import type { MascotRenderer } from "../types/mascot-renderer.interface";
import { getMascotReaction } from "../utils/get-mascot-reaction.util";
import {
  getPlaceholderPose,
  STILL_POSE,
} from "../utils/get-placeholder-pose.util";

const { durations, easings, springs } = motionTokens;

/** How the head and eyes ease from one pose to the next, unless still. */
const EASED = "transition-transform ease-enter motion-reduce:transition-none";

/** How far down the square the eyes are, which they close about. */
const EYE_LINE = "50% 39%";

/** One layer of the drawing. They share a square, so they line up. */
const Shapes = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 56 56" className="absolute inset-0 size-full">
    {children}
  </svg>
);

/**
 * A stand-in for the drawn Mascot: a few shapes on the contract's inputs. CSS
 * eases it from pose to pose, and `motion` runs its loops and one-shots. Only
 * whole layers move, by `transform` and `opacity`, so a loop costs the page
 * nothing per frame. In a hidden tab the loops rest, and start again when it's
 * back. The Rive renderer replaces it.
 */
export const PlaceholderMascot: MascotRenderer = ({ signals, isStill }) => {
  const { inputs, fired } = useMascotInputs(signals);
  const isAsleep = useHasDozedOff(getMascotReaction(inputs) === "idle");
  const pose = isStill ? STILL_POSE : getPlaceholderPose(inputs, isAsleep);
  const hop = useTriggerAnimation(fired.flip, isStill, HOP);
  const arrow = useTriggerAnimation(fired.send, isStill, ARROW_SHOT);
  const isTabHidden = useDocumentHidden();
  const settle = (transition: Transition) =>
    isStill || isTabHidden ? INSTANT : transition;
  const bob = isTabHidden ? 0 : pose.bob;
  const eyeLoop = EYE_LOOPS[isTabHidden ? "none" : pose.motion];

  return (
    <motion.div
      data-mascot-drawing=""
      data-mascot-pose={pose.name}
      className="relative size-full"
      // No `initial={false}` on the two looping layers: it would skip to the
      // loop's end on mount, and it would stand still until something changed.
      animate={{
        transform:
          bob === 0
            ? "translateY(0px)"
            : ["translateY(0px)", `translateY(-${bob}px)`, "translateY(0px)"],
      }}
      transition={settle(
        bob === 0
          ? springs.snappy
          : {
              duration: durations.loop / pose.bobSpeed,
              // The page is left to load before it starts to breathe.
              delay: durations.loop,
              ease: easings.standard,
              repeat: Number.POSITIVE_INFINITY,
            },
      )}
    >
      <motion.div className="absolute inset-0" animate={hop}>
        <Shapes>
          {/* The legs, standing on the composer's edge, the body and a wing. */}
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
          <path
            d="M20 38q7 9 15 3"
            className="fill-none stroke-on-surface-muted"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </Shapes>
        {/* The arrow (سهم), shot upward on send. */}
        <motion.div
          data-mascot-arrow=""
          className="absolute inset-0"
          animate={arrow}
        >
          <Shapes>
            <path
              d="M45 48V27M42 31l3-5 3 5"
              className="fill-none stroke-primary"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Shapes>
        </motion.div>
        {/* The head. */}
        <div
          className={cn("absolute inset-0 duration-enter", EASED)}
          style={{
            transformOrigin: "50% 43%",
            transform: `translate(${pose.headX}px, ${pose.headY}px) rotate(${pose.tilt}deg)`,
          }}
        >
          {/* The hoopoe's crest: a fan of three feathers. */}
          <div
            className={cn("absolute inset-0 duration-enter", EASED)}
            style={{
              transformOrigin: "50% 27%",
              transform: `scaleY(${pose.crest})`,
            }}
          >
            <Shapes>
              <path
                d="M28 15q-4-6 0-12q4 6 0 12M26 15q-8-2-9-10q8 1 9 10M30 15q8-2 9-10q-8 1-9 10"
                className="fill-surface-elevated stroke-on-surface-muted"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </Shapes>
          </div>
          <Shapes>
            <circle
              cx="28"
              cy="24"
              r="11"
              className="fill-surface-elevated stroke-on-surface-muted"
              strokeWidth="1.5"
            />
            {/* The beak. */}
            <path d="M25.5 27h5L28 32z" className="fill-on-surface-muted" />
          </Shapes>
          {/* The eyes: how far open, what they go round, where they look. */}
          <div
            className={cn("absolute inset-0 duration-micro", EASED)}
            style={{
              transformOrigin: EYE_LINE,
              transform: `scaleY(${pose.eyesOpen})`,
            }}
          >
            <motion.div
              className="absolute inset-0"
              style={{ originY: 0.39 }}
              animate={eyeLoop.animate}
              transition={settle(eyeLoop.transition)}
            >
              <div
                className={cn("absolute inset-0 duration-micro", EASED)}
                style={{
                  transform: `translate(${pose.eyesX}px, ${pose.eyesY}px)`,
                }}
              >
                <Shapes>
                  <circle cx="24" cy="22" r="2" className="fill-on-surface" />
                  <circle cx="32" cy="22" r="2" className="fill-on-surface" />
                </Shapes>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
