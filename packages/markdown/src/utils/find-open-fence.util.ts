import { readBlockEnd } from "./read-block-end.util";

/**
 * The offset of the line that opens the code fence `source` ends inside.
 * Undefined when every fence has ended: with its closing fence, or with the
 * quote or list item it's in.
 */
export const findOpenFence = (source: string): number | undefined => {
  const end = readBlockEnd(source);

  return end.type === "fence" ? end.lines[end.first]?.start : undefined;
};
