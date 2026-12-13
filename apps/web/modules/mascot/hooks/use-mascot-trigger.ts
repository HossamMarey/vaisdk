import { useLayoutEffect, useState } from "react";

import type { MascotSignals } from "../services/mascot-signals.interface";
import type { MascotTrigger } from "../types/mascot-signals.types";

/** Kept per `MascotSignals` so a hero-to-composer handoff keeps its trigger. */
const lastTriggerBySignals = new WeakMap<MascotSignals, MascotTrigger>();

/** The trigger that fired last, if any has. */
export const useMascotTrigger = (
  signals: MascotSignals,
): MascotTrigger | undefined => {
  const [trigger, setTrigger] = useState<MascotTrigger | undefined>(() =>
    lastTriggerBySignals.get(signals),
  );

  useLayoutEffect(
    () =>
      signals.subscribe((name) => {
        if (name === "send" || name === "flip") {
          lastTriggerBySignals.set(signals, name);
          setTrigger(name);
        }
      }),
    [signals],
  );

  return trigger;
};
