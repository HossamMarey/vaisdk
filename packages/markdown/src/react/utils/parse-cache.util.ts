import type { Root } from "hast";

import { PARSE_CACHE_LIMIT } from "../constants/parse-cache.const";
import { parseBlock } from "./parse-block.util";

/**
 * All that a parse depends on. It's the cache's key, so an option added to
 * `parseBlock` becomes part of the key by itself.
 */
type ParseArguments = Parameters<typeof parseBlock>;

/**
 * Parsed Blocks, outside React so that they outlive their components. A `Map`
 * lists its keys oldest first, which is the order they're dropped in.
 */
const trees = new Map<string, Root>();
/** The length of all the keys, which hold the Markdown. */
let size = 0;

const toKey = (args: ParseArguments): string => JSON.stringify(args);

/** A Block's HTML tree: the kept one, or a new parse. Don't change it. */
export const readParsedBlock = (...args: ParseArguments): Root =>
  trees.get(toKey(args)) ?? parseBlock(...args);

/** Forgets every kept tree, so a measurement can start from nothing. */
export const clearParseCache = (): void => {
  trees.clear();
  size = 0;
};

/**
 * Keeps a tree as the newest one, dropping the oldest beyond the limit. A Block
 * bigger than the whole limit isn't kept.
 */
export const keepParsedBlock = (tree: Root, ...args: ParseArguments): void => {
  const key = toKey(args);

  if (key.length > PARSE_CACHE_LIMIT) {
    return;
  }
  if (!trees.delete(key)) {
    size += key.length;
  }
  trees.set(key, tree);

  for (const oldest of trees.keys()) {
    if (size <= PARSE_CACHE_LIMIT) {
      break;
    }
    trees.delete(oldest);
    size -= oldest.length;
  }
};
