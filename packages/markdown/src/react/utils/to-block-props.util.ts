import type { Block } from "../../types/block.types";

/**
 * What each Block's component is given, the same with the memory
 * (`Markdown`) and without it (`NaiveMarkdown`).
 */
export const toBlockProps = (blocks: Block[], isStreaming: boolean) =>
  blocks.map(({ key, source }) => ({
    blockKey: key,
    // Blank lines after a Block change nothing in it, so they don't count.
    source: source.trimEnd(),
    isLive: isStreaming && key === blocks.length - 1,
  }));
