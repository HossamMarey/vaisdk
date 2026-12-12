import type { Chat } from "@ai-sdk/react";

import type { ChatMessage } from "@sahm/shared";

import type { MascotConversation, MascotSignals } from "@/modules/mascot";

import { getAnswerEnd } from "../utils/get-answer-end.util";

const hasPendingToolCall = ({ parts }: ChatMessage): boolean =>
  parts.some(
    (part) =>
      part.type === "tool-webSearch" &&
      part.state !== "output-available" &&
      part.state !== "output-error",
  );

const readConversation = ({
  messages,
  status,
}: Chat<ChatMessage>): MascotConversation => {
  const isAnswering = status === "submitted" || status === "streaming";
  const last = messages.at(-1);
  const answer = last?.role === "assistant" ? last : undefined;

  return {
    isSearching:
      isAnswering && answer !== undefined && hasPendingToolCall(answer),
    isStreaming: isAnswering,
    hasError: status === "error",
    isStopped:
      !isAnswering &&
      answer !== undefined &&
      getAnswerEnd(answer) === "stopped",
    isHero: messages.length === 0 && !isAnswering,
  };
};

/**
 * Tells the Mascot how the Conversation stands, now and after each change, and
 * returns what ends that. It renders nothing.
 */
export const publishConversationSignals = (
  chat: Chat<ChatMessage>,
  signals: MascotSignals,
): (() => void) => {
  const publish = () => signals.setConversation(readConversation(chat));
  const unsubscribes = [
    chat["~registerMessagesCallback"](publish),
    chat["~registerStatusCallback"](publish),
    chat["~registerErrorCallback"](publish),
  ];

  publish();

  return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
};
