"use client";

import { motion } from "motion/react";
import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

import { useReducedMotion } from "@/common/hooks/use-reduced-motion";
import { cn } from "@/common/utils/cn.util";

import { useFlight } from "../hooks/use-flight";
import { useIsHydrated } from "../hooks/use-is-hydrated";
import { useMascotReaction } from "../hooks/use-mascot-reaction";
import { useMascotTrigger } from "../hooks/use-mascot-trigger";
import type { MascotSignals } from "../services/mascot-signals.interface";
import type { MascotRenderer } from "../types/mascot-renderer.interface";
import type { MascotPlacement } from "../types/mascot-signals.types";
import type { MascotStage } from "../types/mascot-stage.types";
import { PlaceholderMascot } from "./placeholder-mascot";

/** What draws it. The Rive renderer takes the placeholder's place here. */
const Drawing: MascotRenderer = PlaceholderMascot;

interface MascotProps {
  signals: MascotSignals;
  /** Whether it stands large in the hero or perches on the composer. */
  placement?: MascotPlacement;
  /** Puts it, while perched. It sizes and hides itself, never places. */
  className?: string;
  /** Given, it moves between the stage's slots, which say its placement. */
  stage?: MascotStage;
}

/** What holds the box while it moves from slot to slot. It draws nothing. */
const createHolder = (): HTMLElement | null => {
  if (typeof document === "undefined") {
    return null;
  }
  const holder = document.createElement("div");
  holder.className = "contents";

  return holder;
};

/**
 * The Mascot's box: what the app does, whatever draws it. It's decoration, so
 * screen readers skip it and clicks pass through. Its attributes say what the
 * drawing is told to do.
 */
export const Mascot = ({
  signals,
  placement: fixedPlacement = "perched",
  className,
  stage,
}: MascotProps) => {
  const isStill = useReducedMotion();
  const reaction = useMascotReaction(signals);
  const trigger = useMascotTrigger(signals);
  const placement = stage?.placement ?? fixedPlacement;
  const isHydrated = useIsHydrated();
  const [holder] = useState(() => (stage ? createHolder() : null));
  useLayoutEffect(() => () => holder?.remove(), [holder]);
  // Flies across on a UI locale switch, and between hero and composer perch.
  const flight = useFlight(
    signals,
    isStill,
    placement,
    stage && {
      holder: isHydrated ? holder : null,
      slot: stage.slot,
      departedRef: stage.departedRef,
    },
  );

  const box = (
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
        placement === "perched" && className,
      )}
    >
      <Drawing signals={signals} isStill={isStill} />
    </motion.div>
  );

  if (!stage) {
    return box;
  }

  return isHydrated && holder ? createPortal(box, holder) : null;
};
