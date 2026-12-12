import {
  FULL_PACE_EDITS_PER_SECOND,
  INITIAL_MASCOT_VALUES,
  TYPING_IDLE_MS,
  TYPING_PACE_WINDOW_MS,
} from "../constants/mascot.const";
import type {
  MascotInputName,
  MascotListener,
  MascotValues,
} from "../types/mascot-signals.types";
import type { MascotSignals } from "./mascot-signals.interface";

/** How many edits within the window make a pace of 1. */
const FULL_PACE_EDITS =
  (FULL_PACE_EDITS_PER_SECOND * TYPING_PACE_WINDOW_MS) / 1000;

export const createMascotSignals = (): MascotSignals => {
  let values: MascotValues = INITIAL_MASCOT_VALUES;
  const listeners = new Set<MascotListener>();
  /** When each edit within the pace window was made. */
  let edits: number[] = [];
  let idleTimer: ReturnType<typeof setTimeout> | undefined;

  const tell = (name: MascotInputName) => {
    for (const listener of listeners) {
      listener(name, values);
    }
  };

  /** Takes every value in before telling of any, so they're read together. */
  const set = (changes: Partial<MascotValues>) => {
    const changed = (Object.keys(changes) as (keyof MascotValues)[]).filter(
      (name) => changes[name] !== values[name],
    );

    if (changed.length === 0) {
      return;
    }
    values = { ...values, ...changes };
    changed.forEach(tell);
  };

  const endTyping = () => {
    clearTimeout(idleTimer);
    edits = [];
    set({ isTyping: false, typingPace: 0 });
  };

  return {
    read: () => values,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    setFocused: (isFocused) => set({ isFocused }),
    setEmpty: (isEmpty) => set({ isEmpty }),
    setCaret: ({ direction, x }) =>
      set({ direction, ...(x === undefined ? {} : { caretX: x }) }),
    setConversation: set,
    noteTyping: () => {
      const now = Date.now();

      edits = [...edits, now].filter(
        (madeAt) => now - madeAt < TYPING_PACE_WINDOW_MS,
      );
      clearTimeout(idleTimer);
      idleTimer = setTimeout(endTyping, TYPING_IDLE_MS);
      set({
        isTyping: true,
        typingPace: Math.min(1, edits.length / FULL_PACE_EDITS),
      });
    },
    send: () => {
      endTyping();
      tell("send");
    },
    flip: () => tell("flip"),
  };
};
