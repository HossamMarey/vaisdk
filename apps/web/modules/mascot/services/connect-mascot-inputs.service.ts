import type { MascotInputs } from "../types/mascot-renderer.interface";
import type { MascotValues } from "../types/mascot-signals.types";
import type { MascotSignals } from "./mascot-signals.interface";

/** How long a `send` stays eligible to carry over a hero-to-composer handoff. */
const HANDOFF_SEND_WINDOW_MS = 100;

/**
 * Signals whose `send` fired just before their renderer unmounted, kept only
 * for the same React commit so the newly mounted perched renderer plays the
 * arrow shot together with the flight (docs/mascot-contract.md).
 */
const handoffSend = new WeakSet<MascotSignals>();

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

  if (handoffSend.has(signals)) {
    handoffSend.delete(signals);
    inputs.fire("send");
  }

  let hasRecentSend = false;
  let clearSendTimer: ReturnType<typeof setTimeout> | undefined;

  const unsubscribe = signals.subscribe((name, current) => {
    if (name === "send" || name === "flip") {
      if (name === "send") {
        hasRecentSend = true;
        clearTimeout(clearSendTimer);
        clearSendTimer = setTimeout(() => {
          hasRecentSend = false;
        }, HANDOFF_SEND_WINDOW_MS);
      }
      inputs.fire(name);
      return;
    }
    set(name, current);
  });

  return () => {
    clearTimeout(clearSendTimer);
    unsubscribe();

    if (hasRecentSend) {
      handoffSend.add(signals);
      // Only a same-commit mount consumes this; stale entries expire at once.
      queueMicrotask(() => {
        handoffSend.delete(signals);
      });
    }
  };
};
