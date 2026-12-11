import { WORD } from "./direction.const";
import type { TextDir } from "./text-dir.types";

const ARABIC = /\p{Script=Arabic}/u;
const LATIN = /\p{Script=Latin}/u;

/**
 * The direction most of a text's words have. It counts the words written in
 * Arabic script and the words written in Latin script, and returns the
 * direction of the larger count. A tie goes to the direction of the first strong
 * letter, and text with no letters at all gives `fallback`.
 *
 * It reads the text it's given: the caller takes code, URLs, math and Citations
 * out first. A word's script is its first letter's. Words in other scripts
 * aren't counted, but a text of nothing else reads left to right.
 */
export const detectDir = (text: string, fallback: TextDir): TextDir => {
  let arabic = 0;
  let latin = 0;
  let first: TextDir | undefined;

  for (const [word] of text.matchAll(WORD)) {
    const letter = word.charAt(0);
    const dir = ARABIC.test(letter) ? "rtl" : "ltr";

    first ??= dir;
    if (dir === "rtl") {
      arabic += 1;
    } else if (LATIN.test(letter)) {
      latin += 1;
    }
  }

  if (first === undefined) {
    return fallback;
  }
  if (arabic === latin) {
    return first;
  }

  return arabic > latin ? "rtl" : "ltr";
};
