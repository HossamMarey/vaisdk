import type { MascotValues } from "../types/mascot-signals.types";

/**
 * Whether the Mascot's art is ready to show people. The stand-in drawing is not,
 * so until the Rive art lands (#112) the Mascot, its hero spot and its setting
 * are left out. #112 flips this to true. Meanwhile `SHOW_PLACEHOLDER_MASCOT=1`
 * on the server shows the stand-in, which is how its tests run.
 */
export const IS_MASCOT_ART_READY = false;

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
