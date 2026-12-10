import type { ChatMessage } from "@sahm/shared";

/**
 * Whether a part of a Message has anything to see. A Provider may send
 * Reasoning or text with no words in it, only its own notes.
 */
export const isVisiblePart = (part: ChatMessage["parts"][number]): boolean => {
  if (part.type === "text") {
    return part.text.length > 0;
  }
  if (part.type === "reasoning") {
    return /\S/.test(part.text);
  }
  return part.type !== "step-start";
};

/** Whether there is anything of a Message to see yet. */
export const hasVisiblePart = ({ parts }: ChatMessage): boolean =>
  parts.some(isVisiblePart);
