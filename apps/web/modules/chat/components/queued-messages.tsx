"use client";

import { useStore } from "zustand";

import { CHAT_COPY } from "@sahm/i18n";

import type { Locale } from "@/config/locales.const";

import type { MessageQueueStore } from "../store/message-queue-store";
import { getTextLang } from "../utils/get-text-lang.util";

interface QueuedMessagesProps {
  queue: MessageQueueStore;
  locale: Locale;
}

/** The Queued messages, waiting above the composer in the order they'll go. */
export const QueuedMessages = ({ queue, locale }: QueuedMessagesProps) => {
  const messages = useStore(queue, (state) => state.messages);
  const copy = CHAT_COPY[locale];

  if (messages.length === 0) {
    return null;
  }

  return (
    <ol aria-label={copy.queuedMessagesLabel}>
      {messages.map(({ id, text }) => (
        <li key={id}>
          <p dir="auto" lang={getTextLang(text)}>
            {text}
          </p>
        </li>
      ))}
    </ol>
  );
};
