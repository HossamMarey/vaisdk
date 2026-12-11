import type { Root } from "hast";

import { settleDir, type TextDir } from "@sahm/shared";

import { readProseText } from "../../utils/read-prose-text.util";
import { repairIncomplete } from "../../utils/repair-incomplete.util";
import { splitBlocks } from "../../utils/split-blocks.util";
import { keepParsedBlock, readParsedBlock } from "./parse-cache.util";
import { parseBlock } from "./parse-block.util";

interface GetBlockDirsOptions {
  /** The direction of what comes before the first Block. */
  inherited: TextDir;
  isStreaming?: boolean;
  shouldKeepLineBreaks?: boolean;
  /** Parse past the parse cache, as the bench's naive renderer does. */
  isCached?: boolean;
}

/** Each Final block's prose, with its tree: it's worked out once per parse. */
const proseOfTree = new WeakMap<Root, string>();

const readProse = (tree: Root): string => {
  let prose = proseOfTree.get(tree);

  if (prose === undefined) {
    prose = readProseText(tree);
    proseOfTree.set(tree, prose);
  }

  return prose;
};

/**
 * The direction of every Block of a Markdown text, in order. Each is settled by
 * its own first prose words (see `settleDir`), and a Block that hasn't enough
 * of them yet keeps the direction of the one before it. The first Block starts
 * from `inherited`.
 *
 * It's asked again for every token, so what it parses is cached, all but the
 * Live block. Pass what `Markdown` gets, so that the two share each parse.
 */
export const getBlockDirs = (
  text: string,
  {
    inherited,
    isStreaming = false,
    shouldKeepLineBreaks = false,
    isCached = true,
  }: GetBlockDirsOptions,
): TextDir[] => {
  const blocks = splitBlocks(text);
  const dirs: TextDir[] = [];
  let before = inherited;

  for (const { key, source } of blocks) {
    const isLive = isStreaming && key === blocks.length - 1;
    // Asked for as the renderer does, so that the two share what's cached.
    const markdown = isLive
      ? repairIncomplete(source.trimEnd())
      : source.trimEnd();
    const tree = isCached
      ? readParsedBlock(markdown, shouldKeepLineBreaks)
      : parseBlock(markdown, shouldKeepLineBreaks);

    if (isCached && !isLive) {
      keepParsedBlock(tree, markdown, shouldKeepLineBreaks);
    }
    const { dir } = settleDir(
      isCached ? readProse(tree) : readProseText(tree),
      {
        fallback: before,
        isFinal: !isLive,
      },
    );

    dirs.push(dir);
    before = dir;
  }

  return dirs;
};
