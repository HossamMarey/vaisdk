import type { TokenizerExtension } from "marked";

/** `$$` on a line of its own, perhaps with something after it but no `$`. */
const OPENING = /^ {0,3}\$\$[^$\n]*(?:\n|$)/;

/** The closing `$$`, on a line of its own. */
const CLOSING = /^ {0,3}\$\$+[ \t]*(?:\n|$)/m;

/**
 * Teaches the lexer that a math block is one Block, blank lines and all. Left
 * unclosed, it runs to the end of the text, as a code fence does.
 */
export const mathBlockExtension: TokenizerExtension = {
  name: "math",
  level: "block",
  // Where a math block may cut a paragraph short.
  start: (text) => /\n {0,3}\$\$[^$\n]*(?=\n|$)/.exec(text)?.index,
  tokenizer: (text) => {
    const opening = OPENING.exec(text)?.[0];

    if (opening === undefined) {
      return undefined;
    }
    const rest = text.slice(opening.length);
    const closing = CLOSING.exec(rest);
    const raw = closing
      ? opening + rest.slice(0, closing.index + closing[0].length)
      : text;

    return { type: "math", raw };
  },
};
