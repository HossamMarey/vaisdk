import { useLayoutEffect, useState } from "react";

import type { MascotSignals } from "../services/mascot-signals.interface";
import type { MascotTrigger } from "../types/mascot-signals.types";

/** The trigger that fired last, if any has. */
export const useMascotTrigger = (
  signals: MascotSignals,
): MascotTrigger | undefined => {
  const [trigger, setTrigger] = useState<MascotTrigger>();

  useLayoutEffect(
    () =>
      signals.subscribe((name) => {
        if (name === "send" || name === "flip") {
          setTrigger(name);
        }
      }),
    [signals],
  );

  return trigger;
};
