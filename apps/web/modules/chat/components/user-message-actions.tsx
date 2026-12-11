"use client";

import type { Chat } from "@ai-sdk/react";
import { Pencil } from "lucide-react";

import { CHAT_COPY } from "@sahm/i18n";
import type { ChatMessage } from "@sahm/shared";

import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { Button } from "@/common/components/ui/button";
import type { Locale } from "@/config/locales.const";

import { useChatSelector } from "../hooks/use-chat-selector";

interface UserMessageActionsProps {
  chat: Chat<ChatMessage>;
  messageId: string;
  locale: Locale;
  onEdit: (messageId: string) => void;
}

/**
 * Under each of the person's Messages: Edit, hidden while an Answer streams so
 * that nothing cuts it off by accident. The row keeps its height then, so the
 * Conversation doesn't jump.
 */
export const UserMessageActions = ({
  chat,
  messageId,
  locale,
  onEdit,
}: UserMessageActionsProps) => {
  const isAnswering = useChatSelector(
    chat,
    ({ status }) => status === "submitted" || status === "streaming",
  );
  const copy = CHAT_COPY[locale];

  return (
    <div className="flex h-9 justify-end pointer-coarse:h-touch-target">
      {isAnswering ? null : (
        <IconTooltip label={copy.editLabel}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={copy.editLabel}
            onClick={() => onEdit(messageId)}
            className="rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none"
          >
            <Pencil className="size-lg" aria-hidden="true" />
          </Button>
        </IconTooltip>
      )}
    </div>
  );
};
