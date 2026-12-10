import type { ChatMessage } from "@sahm/shared";

/** How an Answer ended before it was complete. */
export type AnswerEnd = "stopped" | "cut-off";

/** Unset on an Answer that is complete, or still streaming. */
export const getAnswerEnd = ({
  metadata,
}: ChatMessage): AnswerEnd | undefined => {
  if (metadata?.errorCode === "aborted") {
    return "stopped";
  }
  return metadata?.isCutOff ? "cut-off" : undefined;
};
