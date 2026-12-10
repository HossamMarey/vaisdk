import type { Root } from "hast";
import { useMemo } from "react";

import { keepParsedBlock, readParsedBlock } from "../utils/parse-cache.util";

/**
 * A Block's Markdown parsed, from the cache if it was kept. Only a Final block
 * is kept: the Live block's text is about to change.
 */
export const useParsedBlock = (
  source: string,
  isLive: boolean,
  shouldKeepLineBreaks: boolean,
): Root => {
  const tree = useMemo(
    () => readParsedBlock(source, shouldKeepLineBreaks),
    [source, shouldKeepLineBreaks],
  );

  if (!isLive) {
    keepParsedBlock(tree, source, shouldKeepLineBreaks);
  }

  return tree;
};
