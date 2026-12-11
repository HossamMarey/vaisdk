import ar from "./ar.json";
import en from "./en.json";

/** The shape of a message catalogue, taken from the English one. */
export type Messages = typeof en;

/**
 * Every interface message, per UI locale. Typing the Arabic catalogue as
 * `Messages` makes a key missing from either file fail typecheck.
 */
export const MESSAGES = { en, ar } as const satisfies Record<
  "en" | "ar",
  Messages
>;
