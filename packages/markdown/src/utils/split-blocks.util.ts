import { Lexer, Marked } from "marked";

import type { Block } from "../types/block.types";
import { mathBlockExtension } from "./math-block-extension.util";

const { defaults } = new Marked({
  gfm: true,
  extensions: [mathBlockExtension],
  tokenizer: {
    // Reference-style links aren't supported, so a definition is plain text.
    // Left on, the lexer also drops a reference that is defined twice.
    def: () => undefined,
  },
});

/** The numbers of the lines that a Block starts on, in order. */
const findFirstLines = (text: string): number[] => {
  const lines: number[] = [];
  let line = 0;

  for (const token of new Lexer(defaults).blockTokens(text)) {
    // Blank lines belong to the Block before them.
    if (token.type !== "space") {
      lines.push(line);
    }
    line += token.raw.split("\n").length - 1;
  }

  return lines;
};

/**
 * Splits Markdown into its top-level Blocks. Joining their sources gives back
 * `text` exactly.
 */
export const splitBlocks = (text: string): Block[] => {
  if (text === "") {
    return [];
  }
  const lineOffsets = [
    0,
    ...Array.from(
      text.matchAll(/\r\n?|\n/g),
      (match) => match.index + match[0].length,
    ),
  ];
  const starts = [0];

  // The lexer reads "\n" only, so lines are what both texts agree on.
  for (const line of findFirstLines(text.replace(/\r\n?/g, "\n"))) {
    const offset = lineOffsets[line] ?? text.length;

    if (offset > (starts.at(-1) ?? 0) && offset < text.length) {
      starts.push(offset);
    }
  }

  return starts.map((start, key) => ({
    key,
    source: text.slice(start, starts[key + 1]),
  }));
};
