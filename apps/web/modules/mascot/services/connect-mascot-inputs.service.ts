import type { MascotInputs } from "../types/mascot-renderer.interface";
import type { MascotValues } from "../types/mascot-signals.types";
import type { MascotSignals } from "./mascot-signals.interface";

/**
 * Sets every input from the values as they are, then each one as it changes,
 * and fires each trigger. Returns what ends that.
 */
export const connectMascotInputs = (
  signals: MascotSignals,
  inputs: MascotInputs,
): (() => void) => {
  const set = (name: keyof MascotValues, values: Readonly<MascotValues>) => {
    if (name === "direction") {
      inputs.set(name, values.direction === "rtl" ? 1 : 0);
      return;
    }
    inputs.set(name, values[name]);
  };
  const values = signals.read();

  for (const name of Object.keys(values) as (keyof MascotValues)[]) {
    set(name, values);
  }

  const unsubscribe = signals.subscribe((name, current) => {
    if (name === "send" || name === "flip") {
      inputs.fire(name);
      return;
    }
    set(name, current);
  });

  return unsubscribe;
};
