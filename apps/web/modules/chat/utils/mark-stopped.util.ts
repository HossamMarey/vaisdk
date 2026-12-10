import type { ChatMessage } from "@sahm/shared";

/**
 * The Conversation with the Answer the person stopped marked `aborted`. One
 * stopped before anything arrived isn't in it yet, so it's added, empty, to
 * carry the mark.
 */
export const markStopped = (
  messages: ChatMessage[],
  stopped: ChatMessage,
): ChatMessage[] => {
  const last = messages.at(-1);
  const isListed = last?.id === stopped.id;
  const answer = isListed ? last : { ...stopped, parts: [] };

  return [
    ...(isListed ? messages.slice(0, -1) : messages),
    { ...answer, metadata: { ...answer.metadata, errorCode: "aborted" } },
  ];
};
