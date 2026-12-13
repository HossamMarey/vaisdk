/**
 * What the Mascot is told, under the names of the contract in
 * `docs/mascot-contract.md`. Only facts about the composer and the
 * Conversation: never any of the text.
 */
import type { TextDir } from "@sahm/shared";

/** The inputs that hold a value. */
export type MascotValues = {
  /** Focus is in the composer. */
  isFocused: boolean;
  /** The composer holds nothing to send. */
  isEmpty: boolean;
  /** The person typed within the last moment. */
  isTyping: boolean;
  /** From 0, not typing, to 1, fast. */
  typingPace: number;
  /** The Text direction of the caret's line. */
  direction: TextDir;
  /** Where the caret is across the draft, from 0 at the left to 1. */
  caretX: number;
  /** A Tool call is pending. */
  isSearching: boolean;
  /** An Answer is on its way. */
  isStreaming: boolean;
  /** The latest Answer failed. */
  hasError: boolean;
  /** The person stopped the latest Answer. */
  isStopped: boolean;
  /** The Conversation is empty, so the Mascot is its hero. */
  isHero: boolean;
};

/** The values as the contract's inputs take them: `direction` is a number. */
export type MascotInputValues = Omit<MascotValues, "direction"> & {
  /** 0 reads left to right, 1 right to left. */
  direction: 0 | 1;
};

/** What the body does, one at a time. */
export type MascotReaction =
  | "searching"
  | "streaming"
  | "typing"
  | "thoughtful"
  | "sad"
  | "awake"
  | "idle";

/** The inputs that fire once. */
export type MascotTrigger = "send" | "flip";

/** Where the Mascot stands: large in an empty Conversation, or on the composer. */
export type MascotPlacement = "hero" | "perched";

export type MascotInputName = keyof MascotValues | MascotTrigger;

export type MascotCaret = {
  direction: TextDir;
  /** Left out, it stays where it was. */
  x?: number | undefined;
};

export type MascotConversation = Pick<
  MascotValues,
  "isSearching" | "isStreaming" | "hasError" | "isStopped" | "isHero"
>;

/** Told the input that changed or fired, and the values as they are now. */
export type MascotListener = (
  name: MascotInputName,
  values: Readonly<MascotValues>,
) => void;
