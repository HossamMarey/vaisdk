import type { FoldedText } from "./fold-search-text.util";

/** A stretch of the original text, from `start` up to `end`. */
export interface TextSpan {
  start: number;
  end: number;
}

/**
 * Where `needle`, already folded, is found in a folded text, one after the
 * other without overlapping, as spans of the original.
 */
export const findInText = (
  { text, starts, ends }: FoldedText,
  needle: string,
): TextSpan[] => {
  const spans: TextSpan[] = [];

  if (needle === "") {
    return spans;
  }
  let at = text.indexOf(needle);

  while (at !== -1) {
    // Both are in range: `at` and the needle's end are inside `text`.
    spans.push({ start: starts[at]!, end: ends[at + needle.length - 1]! });
    at = text.indexOf(needle, at + needle.length);
  }
  return spans;
};
