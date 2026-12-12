import { LATIN_LEAD_WORD_COUNT, WORD } from "./direction.const";
import type { TextDir } from "./text-dir.types";

const ARABIC = /\p{Script=Arabic}/u;

interface SettleLineDirOptions {
  /** The direction of the line before this one. */
  fallback: TextDir;
}

/**
 * The settling rule for a line of plain text, which a person types. The first of
 * its words that make it clear decide its direction, for good: right to left
 * once its Arabic words outnumber the others, so an Arabic first word is enough;
 * left to right once it has `LATIN_LEAD_WORD_COUNT` others and they outnumber
 * the Arabic. Until then it keeps the direction before it, as an Arabic line
 * often opens with a name or two in English.
 *
 * It doesn't matter whether the line is still being typed, so a line changes at
 * most once, and what's on screen when it's sent is what the sent one shows.
 * Like `detectDir`, it reads the text it's given: code and URLs come out first.
 */
export const settleLineDir = (
  line: string,
  { fallback }: SettleLineDirOptions,
): TextDir => {
  let arabic = 0;
  let others = 0;

  for (const [word] of line.matchAll(WORD)) {
    if (ARABIC.test(word.charAt(0))) {
      arabic += 1;
    } else {
      others += 1;
    }
    if (arabic > others) {
      return "rtl";
    }
    if (others >= LATIN_LEAD_WORD_COUNT && others > arabic) {
      return "ltr";
    }
  }

  return fallback;
};
