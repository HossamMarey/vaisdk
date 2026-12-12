import type { Root } from "hast";

import { settleDir, settleLineDir, type TextDir } from "@sahm/shared";

import { readProseLines } from "../../utils/read-prose-text.util";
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

interface BlockDir {
  dir: TextDir;
  /** The direction it ends in, which what follows it starts from. */
  end: TextDir;
}

/**
 * A Block of the person's own Message, which keeps the lines they typed: each
 * goes by `settleLineDir`, as it did in the composer. The Block has the first
 * one's direction, and ends in the last one's.
 */
const settleTypedLines = (lines: string[], before: TextDir): BlockDir => {
  const [first, ...rest] = lines.filter((line) => line.trim() !== "");
  const dir = first ? settleLineDir(first, { fallback: before }) : before;
  const end = rest.reduce<TextDir>(
    (fallback, line) => settleLineDir(line, { fallback }),
    dir,
  );

  return { dir, end };
};

const settleBlock = (
  tree: Root,
  before: TextDir,
  isLive: boolean,
  shouldKeepLineBreaks: boolean,
): BlockDir => {
  const lines = readProseLines(tree);

  if (shouldKeepLineBreaks) {
    return settleTypedLines(lines, before);
  }
  const { dir } = settleDir(lines.join(" "), {
    fallback: before,
    isFinal: !isLive,
  });

  return { dir, end: dir };
};

/**
 * Each Final block's direction, kept with its tree for as long as the parse
 * cache keeps that, so it's worked out once. It depends on the direction before
 * the Block too.
 */
const dirsOfTree = new WeakMap<Root, Partial<Record<TextDir, BlockDir>>>();

const readFinalBlockDir = (
  tree: Root,
  before: TextDir,
  shouldKeepLineBreaks: boolean,
): BlockDir => {
  const known = dirsOfTree.get(tree) ?? {};
  const settled =
    known[before] ?? settleBlock(tree, before, false, shouldKeepLineBreaks);

  known[before] = settled;
  dirsOfTree.set(tree, known);

  return settled;
};

/**
 * The direction of every Block of a Markdown text, in order. Each is settled by
 * its own first prose words (see `settleDir`), and a Block that hasn't enough
 * of them yet keeps the direction of the one before it. The first Block starts
 * from `inherited`. With line breaks kept, as in the person's own Message, each
 * line is settled by `settleLineDir` instead.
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
    // Not for the Live block: a Final block of the same text shares its tree.
    const settled =
      isCached && !isLive
        ? readFinalBlockDir(tree, before, shouldKeepLineBreaks)
        : settleBlock(tree, before, isLive, shouldKeepLineBreaks);

    dirs.push(settled.dir);
    before = settled.end;
  }

  return dirs;
};
