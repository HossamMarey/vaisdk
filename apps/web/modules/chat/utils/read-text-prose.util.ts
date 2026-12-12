import { LTR_STYLES } from "../constants/markdown-style.const";
import type { MarkdownStyling } from "../types/markdown-styling.interface";
import { readMarkdownStyling } from "./read-markdown-styling.util";

/**
 * What each line of typed text says outside code and addresses, which is what
 * its direction goes by. Unset for a line of a code block.
 */
export const readTextProse = (
  text: string,
  styling: MarkdownStyling = readMarkdownStyling(text),
): (string | undefined)[] => {
  let prose = text;

  for (const { from, to, style } of styling.spans) {
    if (LTR_STYLES.has(style)) {
      const blank = prose.slice(from, to).replace(/[^\n]/g, " ");
      prose = prose.slice(0, from) + blank + prose.slice(to);
    }
  }
  const codeLines = new Set(
    styling.lines
      .filter(({ kind }) => kind === "code")
      .map(({ index }) => index),
  );

  return prose
    .split("\n")
    .map((line, index) => (codeLines.has(index) ? undefined : line));
};
