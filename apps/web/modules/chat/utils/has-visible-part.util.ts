import type { ChatMessage } from "@sahm/shared";

/** Whether there is anything of a Message to see yet. */
export const hasVisiblePart = ({ parts }: ChatMessage): boolean =>
  parts.some((part) =>
    part.type === "text" ? part.text.length > 0 : part.type !== "step-start",
  );
