import type { Chat } from "@ai-sdk/react";

import type { ChatMessage } from "@sahm/shared";

import type { MessageEditStore } from "../store/message-edit-store";
import type { MessageQueueStore } from "../store/message-queue-store";

/**
 * Sends the Queued message whose turn it is, unless the queue is paused or an
 * edit holds it back: of that Queued message, or of a sent Message, during
 * which nothing else may start an Answer.
 */
export const sendNextQueued = (
  chat: Chat<ChatMessage>,
  queue: MessageQueueStore,
  editStore: MessageEditStore,
): void => {
  const { edit } = editStore.getState();

  if (edit?.target === "sent") {
    return;
  }
  const next = queue.getState().takeNext(edit?.id);

  if (next) {
    void chat.sendMessage({ text: next.text });
  }
};
