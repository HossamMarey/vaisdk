"use client";

import { motion } from "motion/react";

import { useReducedMotion } from "@/common/hooks/use-reduced-motion";
import { cn } from "@/common/utils/cn.util";

import { useFlight } from "../hooks/use-flight";
import { useMascotReaction } from "../hooks/use-mascot-reaction";
import { useMascotTrigger } from "../hooks/use-mascot-trigger";
import type { MascotSignals } from "../services/mascot-signals.interface";
import type { MascotRenderer } from "../types/mascot-renderer.interface";
import type { MascotPlacement } from "../types/mascot-signals.types";
import { PlaceholderMascot } from "./placeholder-mascot";

/** What draws it. The Rive renderer takes the placeholder's place here. */
const Drawing: MascotRenderer = PlaceholderMascot;

interface MascotProps {
  signals: MascotSignals;
  /** Whether it stands large in the hero or perches on the composer. */
  placement?: MascotPlacement;
  /** Where the caller puts it. It sizes and hides itself, never places. */
  className?: string;
}

/**
 * The Mascot's box: what the app does, whatever draws it. It's decoration, so
 * screen readers skip it and clicks pass through. Its attributes say what the
 * drawing is told to do.
 */
export const Mascot = ({
  signals,
  placement = "perched",
  className,
}: MascotProps) => {
  const isStill = useReducedMotion();
  const reaction = useMascotReaction(signals);
  const trigger = useMascotTrigger(signals);
  // Flies across on a UI locale switch, and between hero and composer perch.
  const flight = useFlight(signals, isStill, placement);

  return (
    <motion.div
      ref={flight.ref}
      animate={flight.controls}
      aria-hidden="true"
      data-mascot=""
      data-mascot-placement={placement}
      data-mascot-reaction={isStill ? "still" : reaction}
      data-mascot-trigger={trigger}
      className={cn(
        "pointer-events-none",
        placement === "perched" && "size-mascot-size",
        className,
      )}
    >
      <Drawing signals={signals} isStill={isStill} />
    </motion.div>
  );
};
