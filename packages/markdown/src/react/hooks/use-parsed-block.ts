import type { Root } from "hast";
import { useMemo } from "react";

import { repairIncomplete } from "../../utils/repair-incomplete.util";
import { keepParsedBlock, readParsedBlock } from "../utils/parse-cache.util";

/**
 * A Block's Markdown parsed, from the cache if it was kept. Only the Live block
 * can be half-written, so only it goes through Repair. And only a Final block is
 * kept: the Live block's text is about to change.
 */
export const useParsedBlock = (
  source: string,
  isLive: boolean,
  shouldKeepLineBreaks: boolean,
): Root => {
  const shown = useMemo(
    () => (isLive ? repairIncomplete(source) : source),
    [source, isLive],
  );
  const tree = useMemo(
    () => readParsedBlock(shown, shouldKeepLineBreaks),
    [shown, shouldKeepLineBreaks],
  );

  if (!isLive) {
    keepParsedBlock(tree, shown, shouldKeepLineBreaks);
  }

  return tree;
};
