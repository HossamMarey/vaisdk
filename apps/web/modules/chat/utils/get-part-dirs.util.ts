import { getBlockDirs } from "@sahm/markdown/react";
import type { ChatMessage, TextDir } from "@sahm/shared";

interface PartDirs {
  /** The direction before each part: what a text part's first Block starts from. */
  before: TextDir[];
  /** The direction the Message's text ends in. */
  end: TextDir;
}

/**
 * Follows a Message's direction through its text parts, so that each one's first
 * Block keeps the direction of the Block before it. `inherited` is the direction
 * before the whole Message. The last part is left unread while it's still
 * growing: nothing comes after it.
 */
export const getPartDirs = (
  { role, parts }: ChatMessage,
  inherited: TextDir,
  isStreaming = false,
): PartDirs => {
  const before: TextDir[] = [];
  let current = inherited;

  for (const [index, part] of parts.entries()) {
    before.push(current);
    if (part.type !== "text" || (isStreaming && index === parts.length - 1)) {
      continue;
    }
    const dirs = getBlockDirs(part.text, {
      inherited: current,
      // The person's own lines stay as they typed them.
      shouldKeepLineBreaks: role === "user",
    });

    current = dirs.at(-1) ?? current;
  }

  return { before, end: current };
};
