import type { Locale } from "@/config/locales.const";

const FIRST_LETTER = /\p{L}/u;
const ARABIC = /\p{Script=Arabic}/u;

/**
 * The `lang` of a stretch of text, taken from its first strong letter, the one
 * `dir="auto"` takes its direction from. Unset for text with no letters.
 */
export const getTextLang = (text: string): Locale | undefined => {
  const letter = FIRST_LETTER.exec(text)?.[0];

  if (letter === undefined) {
    return undefined;
  }

  return ARABIC.test(letter) ? "ar" : "en";
};
