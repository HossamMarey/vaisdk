import { useLayoutEffect, useState } from "react";

import { INITIAL_MASCOT_VALUES } from "../constants/mascot.const";
import { connectMascotInputs } from "../services/connect-mascot-inputs.service";
import type { MascotSignals } from "../services/mascot-signals.interface";
import type { MascotInputValues } from "../types/mascot-signals.types";

export type UseMascotInputsResult = {
  inputs: MascotInputValues;
  /** How often each trigger has fired. */
  fired: { send: number; flip: number };
};

/** The contract's inputs as React state, all set before the first paint. */
export const useMascotInputs = (
  signals: MascotSignals,
): UseMascotInputsResult => {
  const [inputs, setInputs] = useState<MascotInputValues>(() => ({
    ...INITIAL_MASCOT_VALUES,
    direction: 0,
  }));
  const [fired, setFired] = useState({ send: 0, flip: 0 });

  useLayoutEffect(
    () =>
      connectMascotInputs(signals, {
        set: (name, value) =>
          // An input it already has renders nothing.
          setInputs((current) =>
            current[name] === value ? current : { ...current, [name]: value },
          ),
        fire: (name) =>
          setFired((current) => ({ ...current, [name]: current[name] + 1 })),
      }),
    [signals],
  );

  return { inputs, fired };
};
