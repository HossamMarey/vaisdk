"use client";

import { motion } from "motion/react";

import { motionTokens } from "@sahm/brand/motion";

import { useLocale } from "@/common/hooks/use-locale";
import { useReducedMotion } from "@/common/hooks/use-reduced-motion";
import { cn } from "@/common/utils/cn.util";

import { useMascotReaction } from "../hooks/use-mascot-reaction";
import { useMascotTrigger } from "../hooks/use-mascot-trigger";
import type { MascotSignals } from "../services/mascot-signals.interface";
import type { MascotRenderer } from "../types/mascot-renderer.interface";
import { PlaceholderMascot } from "./placeholder-mascot";

/** What draws it. The Rive renderer takes the placeholder's place here. */
const Drawing: MascotRenderer = PlaceholderMascot;

interface MascotProps {
  signals: MascotSignals;
  /** Where the caller puts it. It sizes and hides itself, never places. */
  className?: string;
}

/**
 * The Mascot's box: what the app does, whatever draws it. It's decoration, so
 * screen readers skip it and clicks pass through. Its attributes say what the
 * drawing is told to do.
 */
export const Mascot = ({ signals, className }: MascotProps) => {
  const isStill = useReducedMotion();
  const locale = useLocale();
  const reaction = useMascotReaction(signals);
  const trigger = useMascotTrigger(signals);

  return (
    <motion.div
      aria-hidden="true"
      data-mascot=""
      data-mascot-reaction={isStill ? "still" : reaction}
      data-mascot-trigger={trigger}
      // A UI locale switch puts the box at the other end: it flies there.
      layout={isStill ? false : "position"}
      layoutDependency={locale}
      transition={{ layout: motionTokens.springs.flight }}
      className={cn("pointer-events-none size-mascot-size", className)}
    >
      <Drawing signals={signals} isStill={isStill} />
    </motion.div>
  );
};
