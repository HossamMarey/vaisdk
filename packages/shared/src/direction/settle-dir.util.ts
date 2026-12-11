import { detectDir } from "./detect-dir.util";
import { SETTLING_WORD_COUNT, WORD } from "./direction.const";
import type { TextDir } from "./text-dir.types";

interface SettleDirOptions {
  /** The direction of the stretch of text before this one. */
  fallback: TextDir;
  /** Whether the text can no longer grow. */
  isFinal: boolean;
}

interface SettledDir {
  dir: TextDir;
  /** Whether the direction is decided: it won't change as the text grows. */
  isSettled: boolean;
}

/**
 * The settling rule. A stretch of text is judged on its first few prose words
 * only. Until it has that many it keeps the direction before it. Once it has
 * them, or once it's final with fewer, its direction is decided from them and
 * never changes. So it changes at most once, and it gets the same direction
 * growing as when it's drawn again from the saved text.
 *
 * The last word of text that's still growing may be half-written, and a URL may
 * not yet be one, so only what's followed by a space counts until it's final.
 */
export const settleDir = (
  text: string,
  { fallback, isFinal }: SettleDirOptions,
): SettledDir => {
  const counted = isFinal ? text : text.replace(/\S+$/u, "");
  const words = [...counted.matchAll(WORD)];

  if (words.length < SETTLING_WORD_COUNT && !isFinal) {
    return { dir: fallback, isSettled: false };
  }
  const last = words[SETTLING_WORD_COUNT - 1];
  const first = last ? counted.slice(0, last.index + last[0].length) : counted;

  return { dir: detectDir(first, fallback), isSettled: true };
};
