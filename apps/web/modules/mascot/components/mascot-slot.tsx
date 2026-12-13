"use client";

import type { ComponentPropsWithoutRef } from "react";

import { useIsHydrated } from "../hooks/use-is-hydrated";
import type { MascotSignals } from "../services/mascot-signals.interface";
import type { MascotPlacement } from "../types/mascot-signals.types";
import type { MascotStage } from "../types/mascot-stage.types";
import { Mascot } from "./mascot";

interface MascotSlotProps extends ComponentPropsWithoutRef<"div"> {
  stage: MascotStage;
  placement: MascotPlacement;
  signals: MascotSignals;
  /** Whether the Mascot stands here first. Defaults to true. */
  isOccupied?: boolean;
  /** Puts the Mascot's box, while perched. */
  mascotClassName?: string;
}

/**
 * A place for the Mascot to stand. Until React runs, it holds a copy of its
 * own, so the server's HTML is complete; then the one `Mascot` moves in.
 */
export const MascotSlot = ({
  stage,
  placement,
  signals,
  isOccupied = true,
  mascotClassName,
  ...props
}: MascotSlotProps) => {
  const isHydrated = useIsHydrated();

  return (
    <div {...props} ref={stage.slotRefs[placement]}>
      {!isHydrated && isOccupied ? (
        <Mascot
          signals={signals}
          placement={placement}
          {...(mascotClassName ? { className: mascotClassName } : {})}
        />
      ) : null}
    </div>
  );
};
