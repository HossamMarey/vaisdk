import { settleLineDir, type TextDir } from "@sahm/shared";

interface GetLineDirsOptions {
  /** The direction before the first line, such as the UI locale's. */
  inherited: TextDir;
  /** What an empty line has. Left out, it's `inherited`. */
  emptyDir?: TextDir;
}

/**
 * The direction of each line of plain text, as `settleLineDir` decides it. A
 * line that isn't clear yet, or has no letters at all, follows the line before
 * it. An empty line takes no part: the next one follows the last line that had
 * text. An unset line is one of code, which is an LTR island and takes no part
 * either.
 */
export const getLineDirs = (
  lines: readonly (string | undefined)[],
  { inherited, emptyDir = inherited }: GetLineDirsOptions,
): TextDir[] => {
  let before = inherited;

  return lines.map((line) => {
    if (line === undefined) {
      return "ltr";
    }
    if (line.trim() === "") {
      return emptyDir;
    }
    before = settleLineDir(line, { fallback: before });

    return before;
  });
};
