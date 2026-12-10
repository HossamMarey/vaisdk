import type { Element, Root, RootContent } from "hast";

import { splitBlocks } from "../../utils/split-blocks.util";
import { keepParsedBlock, readParsedBlock } from "./parse-cache.util";

interface FindFirstProseLetterOptions {
  isStreaming?: boolean;
  shouldKeepLineBreaks?: boolean;
}

const LETTER = /\p{L}/u;

/**
 * The elements `dir="auto"` passes over once drawn: code, which is an LTR
 * island with its own `dir`, and links, which are isolated in a `<bdi>`.
 */
const NOT_PROSE = new Set(["a", "code", "pre"]);

/** It also passes over whatever already sets a direction in the tree. */
const isProse = ({ tagName, properties }: Element) =>
  !NOT_PROSE.has(tagName) && properties.dir === undefined;

const findLetter = (node: Root | RootContent): string | undefined => {
  if (node.type === "text") {
    return LETTER.exec(node.value)?.[0];
  }
  if (node.type !== "root" && !(node.type === "element" && isProse(node))) {
    return undefined;
  }

  for (const child of node.children) {
    const letter = findLetter(child);

    if (letter !== undefined) {
      return letter;
    }
  }

  return undefined;
};

/**
 * The first letter of the Markdown's prose: the one `dir="auto"` takes the
 * direction from once it's drawn. It reads no further than the Block that has
 * it. It's asked again for every token, so what it parses is cached, all but the
 * Live block. Pass what `Markdown` gets, so that the two share each parse.
 */
export const findFirstProseLetter = (
  text: string,
  {
    isStreaming = false,
    shouldKeepLineBreaks = false,
  }: FindFirstProseLetterOptions = {},
): string | undefined => {
  const blocks = splitBlocks(text);

  for (const { key, source } of blocks) {
    // Asked for as the renderer does, so that the two share what's cached.
    const markdown = source.trimEnd();
    const tree = readParsedBlock(markdown, shouldKeepLineBreaks);

    if (!isStreaming || key < blocks.length - 1) {
      keepParsedBlock(tree, markdown, shouldKeepLineBreaks);
    }
    const letter = findLetter(tree);

    if (letter !== undefined) {
      return letter;
    }
  }

  return undefined;
};
