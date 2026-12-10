"use client";

import { X } from "lucide-react";
import { useId } from "react";
import { useStore } from "zustand";

import { CHAT_COPY } from "@sahm/i18n";

import { Button } from "@/common/components/ui/button";
import type { Locale } from "@/config/locales.const";

import type { MessageQueueStore } from "../store/message-queue-store";
import { getTextLang } from "../utils/get-text-lang.util";

interface QueuedMessagesProps {
  queue: MessageQueueStore;
  locale: Locale;
  /** Called when the control with focus goes away. */
  onFocusLost: () => void;
}

/** The Queued messages, waiting above the composer in the order they'll go. */
export const QueuedMessages = ({
  queue,
  locale,
  onFocusLost,
}: QueuedMessagesProps) => {
  const messages = useStore(queue, (state) => state.messages);
  const idPrefix = useId();
  const copy = CHAT_COPY[locale];

  if (messages.length === 0) {
    return null;
  }
  const handleRemove = (id: string) => {
    queue.getState().remove(id);
    onFocusLost();
  };

  return (
    <ol
      aria-label={copy.queuedMessagesLabel}
      className="mb-sm flex max-h-48 flex-col gap-xs overflow-y-auto"
    >
      {messages.map(({ id, text }) => (
        <li
          key={id}
          className="flex items-center gap-sm rounded-md border border-border bg-surface-muted py-xs ps-md pe-xs"
        >
          <p
            id={`${idPrefix}-${id}`}
            dir="auto"
            lang={getTextLang(text)}
            className="line-clamp-2 min-w-0 flex-1 text-start font-body-sm text-body-sm leading-body-sm whitespace-pre-wrap text-on-surface wrap-break-word rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
          >
            {text}
          </p>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={copy.removeQueuedLabel}
            aria-describedby={`${idPrefix}-${id}`}
            title={copy.removeQueuedLabel}
            onClick={() => handleRemove(id)}
            className="rounded-md text-on-surface-muted hover:bg-surface hover:text-on-surface motion-reduce:transition-none"
          >
            <X className="size-lg" aria-hidden="true" />
          </Button>
        </li>
      ))}
    </ol>
  );
};
