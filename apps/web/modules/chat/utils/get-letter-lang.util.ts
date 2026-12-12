import { detectDir, getDirLang } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";

const HAS_LETTER = /\p{L}/u;

/**
 * The `lang` of a short stretch of text, from the words most of it is in. Unset
 * for text with no letters, which has none of its own.
 */
export const getLetterLang = (text: string): Locale | undefined =>
  HAS_LETTER.test(text) ? getDirLang(detectDir(text, "ltr")) : undefined;
