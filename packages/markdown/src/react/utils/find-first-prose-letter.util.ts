import type { Element, Root, RootContent } from "hast";

import { splitBlocks } from "../../utils/split-blocks.util";
import { parseBlock } from "./parse-block.util";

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
 * it.
 */
export const findFirstProseLetter = (text: string): string | undefined => {
  for (const { source } of splitBlocks(text)) {
    const letter = findLetter(parseBlock(source));

    if (letter !== undefined) {
      return letter;
    }
  }

  return undefined;
};
