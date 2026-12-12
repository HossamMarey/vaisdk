/**
 * An address, without the punctuation that ends a sentence around it, or a
 * number with its sign, currency and separators. A number inside a word, such
 * as "React19", is part of the word.
 */
const ISOLATED =
  /((?:https?:\/\/|www\.|mailto:)[^\s<>]*[^\s<>.,;:!?،؛؟"'»)\]}]|(?<![\p{L}\p{N}_])[+\-−]?\p{Sc}?\p{Nd}+(?:[.,:/\-–٫٬]\p{Nd}+)*[%٪\p{Sc}]?(?![\p{L}\p{N}_]))/u;

/**
 * Cuts a line at the addresses and numbers in it, which the bidi algorithm
 * would otherwise reorder with the words around them. Every other piece, from
 * the second one, is one of them.
 */
export const splitIsolated = (line: string): string[] => line.split(ISOLATED);
