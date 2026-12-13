import type { MascotValues } from "../types/mascot-signals.types";

/** This long without typing, and the person has paused. */
export const TYPING_IDLE_MS = 1000;

/** The typing pace is taken over the last this long. */
export const TYPING_PACE_WINDOW_MS = 1500;

/** Typing this fast or faster is a pace of 1. */
export const FULL_PACE_CHARACTERS_PER_SECOND = 8;

/** This long with nothing happening, and the Mascot falls asleep. */
export const SLEEP_AFTER_MS = 60_000;

export const INITIAL_MASCOT_VALUES = {
  isFocused: false,
  isEmpty: true,
  isTyping: false,
  typingPace: 0,
  direction: "ltr",
  caretX: 0.5,
  isSearching: false,
  isStreaming: false,
  hasError: false,
  isStopped: false,
  isHero: false,
} as const satisfies MascotValues;
