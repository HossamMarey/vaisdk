import { findFirstProseLetter } from "@sahm/markdown/react";
import type { ChatMessage } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";

import { getTextLang } from "./get-text-lang.util";

/**
 * A Message's `lang`, taken from the letter `dir="auto"` takes its direction
 * from: the first one in its prose, so code at the start doesn't count. Unset
 * for a Message with no text.
 */
export const getMessageLang = ({ parts }: ChatMessage): Locale | undefined => {
  let hasText = false;

  for (const part of parts) {
    if (part.type !== "text" || part.text === "") {
      continue;
    }
    hasText = true;
    const letter = findFirstProseLetter(part.text);

    if (letter !== undefined) {
      return getTextLang(letter);
    }
  }

  // With no prose to go by, `dir="auto"` runs left to right.
  return hasText ? "en" : undefined;
};
