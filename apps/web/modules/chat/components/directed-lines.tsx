import type { TextDir } from "@sahm/shared";
import { getDirLang } from "@sahm/shared";

import { cn } from "@/common/utils/cn.util";

import { getLineDirs } from "../utils/get-line-dirs.util";

interface DirectedLinesProps {
  /** Plain text: each line is read as it was written. */
  text: string;
  /** The direction before the first line: the UI locale's. */
  inheritedDir: TextDir;
  /**
   * False while the last line can still grow, as Reasoning does as it streams.
   * Every line before it is final.
   */
  isLastFinal?: boolean;
  className?: string;
}

/**
 * Plain text, one block for each line, each with the direction most of its
 * first words have and the `lang` that goes with it. An empty line is kept as a
 * blank one.
 */
export const DirectedLines = ({
  text,
  inheritedDir,
  isLastFinal = true,
  className,
}: DirectedLinesProps) => {
  const lines = text.split("\n");
  const dirs = getLineDirs(lines, {
    inherited: inheritedDir,
    isFinal: (index) => index < lines.length - 1 || isLastFinal,
  });

  return lines.map((line, index) => {
    const dir = dirs[index] ?? inheritedDir;

    return (
      <span
        key={index}
        data-line=""
        dir={dir}
        lang={getDirLang(dir)}
        className={cn("block text-start", className)}
      >
        {line || <br />}
      </span>
    );
  });
};
