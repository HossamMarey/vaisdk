import { findFirstProseLetter } from "@sahm/markdown/react";
import type { ChatMessage } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";

import { getTextLang } from "./get-text-lang.util";

/**
 * A Message's `lang`, taken from the letter `dir="auto"` takes its direction
 * from: the first one in its prose, so code at the start doesn't count. Unset
 * for a Message with no text.
 */
export const getMessageLang = (
  { role, parts }: ChatMessage,
  isStreaming: boolean,
): Locale | undefined => {
  let hasText = false;

  for (const [index, part] of parts.entries()) {
    if (part.type !== "text" || part.text === "") {
      continue;
    }
    hasText = true;
    const letter = findFirstProseLetter(part.text, {
      // Only the last part can still grow.
      isStreaming: isStreaming && index === parts.length - 1,
      shouldKeepLineBreaks: role === "user",
    });

    if (letter !== undefined) {
      return getTextLang(letter);
    }
  }

  // With no prose to go by, `dir="auto"` runs left to right.
  return hasText ? "en" : undefined;
};
