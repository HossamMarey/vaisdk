import type { TextDir } from "@sahm/shared";
import { getDirLang } from "@sahm/shared";

import { cn } from "@/common/utils/cn.util";

import { getLineDirs } from "../utils/get-line-dirs.util";
import { readTextProse } from "../utils/read-text-prose.util";
import { splitIsolated } from "../utils/split-isolated.util";

interface DirectedLinesProps {
  /** Plain text: each line is read as it was written. */
  text: string;
  /** The direction before the first line: the UI locale's. */
  inheritedDir: TextDir;
  className?: string;
}

/**
 * Plain text, one block for each line, each with the direction its first words
 * make clear and the `lang` that goes with it, as the composer shows it. Each
 * address and number in it is isolated. An empty line is kept as a blank one.
 */
export const DirectedLines = ({
  text,
  inheritedDir,
  className,
}: DirectedLinesProps) => {
  const lines = text.split("\n");
  const dirs = getLineDirs(readTextProse(text), { inherited: inheritedDir });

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
        {line ? (
          splitIsolated(line).map((piece, at) =>
            at % 2 ? <bdi key={at}>{piece}</bdi> : piece,
          )
        ) : (
          <br />
        )}
      </span>
    );
  });
};
