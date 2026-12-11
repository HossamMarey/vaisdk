import { settleDir, type TextDir } from "@sahm/shared";

interface GetLineDirsOptions {
  /** The direction before the first line, such as the UI locale's. */
  inherited: TextDir;
  /** What an empty line has. Left out, it's `inherited`. */
  emptyDir?: TextDir;
  /**
   * Whether a line is final: finished, and not being typed or streamed. Left
   * out, all are.
   */
  isFinal?: (index: number) => boolean;
}

/**
 * The direction of each line of plain text, as `settleDir` decides it, and a
 * line that has no words of its own yet or no letters at all follows the line
 * before it. An empty line takes no part: the next one follows the last line
 * that had text.
 */
export const getLineDirs = (
  lines: readonly string[],
  { inherited, emptyDir = inherited, isFinal = () => true }: GetLineDirsOptions,
): TextDir[] => {
  let before = inherited;

  return lines.map((line, index) => {
    if (line.trim() === "") {
      return emptyDir;
    }
    const { dir } = settleDir(line, {
      fallback: before,
      isFinal: isFinal(index),
    });

    before = dir;

    return dir;
  });
};
