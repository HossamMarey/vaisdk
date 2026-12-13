"use client";

import { motion } from "motion/react";
import { type ReactNode, useState } from "react";

import { motionTokens } from "@sahm/brand/motion";
import { tokens } from "@sahm/brand/tokens";

import { useReducedMotion } from "@/common/hooks/use-reduced-motion";

interface MessageEnterProps {
  role: "user" | "assistant";
  /** True only when this Message just arrived in the Conversation. */
  shouldEnter: boolean;
  children: ReactNode;
}

const USER_ENTER_INITIAL = { opacity: 0, y: tokens.spacing.md } as const;
const ASSISTANT_ENTER_INITIAL = { opacity: 0, y: tokens.spacing.sm } as const;
const ENTER_TARGET = { opacity: 1, y: 0 } as const;
const ENTER_TRANSITION = {
  duration: motionTokens.durations.enter,
  ease: motionTokens.easings.enter,
} as const;
const REDUCED_TRANSITION = { duration: 0 } as const;

/**
 * Soft vertical rise for a newly arrived Message (4A). Animates transform and
 * opacity only so virtualised row heights and stick-to-bottom stay steady.
 */
export const MessageEnter = ({
  role,
  shouldEnter,
  children,
}: MessageEnterProps) => {
  const isReducedMotion = useReducedMotion();
  const [shouldEnterOnMount] = useState(() => shouldEnter && !isReducedMotion);
  const isAnimating = shouldEnterOnMount && !isReducedMotion;

  return (
    <motion.div
      data-message-enter={isAnimating ? "true" : undefined}
      initial={
        isAnimating
          ? role === "user"
            ? USER_ENTER_INITIAL
            : ASSISTANT_ENTER_INITIAL
          : false
      }
      animate={ENTER_TARGET}
      transition={isReducedMotion ? REDUCED_TRANSITION : ENTER_TRANSITION}
      className="w-full min-w-0"
    >
      {children}
    </motion.div>
  );
};
