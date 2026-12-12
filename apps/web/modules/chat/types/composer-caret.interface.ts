import type { TextDir } from "@sahm/shared";

/** Where the draft's caret is, which says nothing of what's written there. */
export interface ComposerCaret {
  /** The Text direction of its line. */
  direction: TextDir;
  /**
   * How far it is across the draft, from 0 at the left to 1. Unset when nothing
   * is laid out to measure.
   */
  x?: number | undefined;
}
