"use client";

import { useTranslations } from "next-intl";
import { Pencil, SendHorizontal, X } from "lucide-react";
import { useId } from "react";
import { useStore } from "zustand";

import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { Button } from "@/common/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
} from "@/common/components/ui/item";
import { useLocale } from "@/common/hooks/use-locale";
import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";

import type { MessageQueueStore } from "../store/message-queue-store";
import { DirectedLines } from "./directed-lines";

interface QueuedMessagesProps {
  queue: MessageQueueStore;
  /**
   * False while the queue has something to wait for, such as a streaming
   * Answer, so its Send button is hidden.
   */
  canSend: boolean;
  /** The one being edited in the composer, if any. */
  editedId?: string | undefined;
  /** Sends the next Queued message, ending a pause. */
  onSend: () => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
  /** Called when the control with focus goes away. */
  onFocusLost: () => void;
}

/** The Queued messages, waiting above the composer in the order they'll go. */
export const QueuedMessages = ({
  queue,
  canSend,
  editedId,
  onSend,
  onEdit,
  onRemove,
  onFocusLost,
}: QueuedMessagesProps) => {
  const messages = useStore(queue, (state) => state.messages);
  const isPaused = useStore(queue, (state) => state.isPaused);
  const idPrefix = useId();
  const t = useTranslations("chat");
  const locale = useLocale();

  if (messages.length === 0) {
    return null;
  }
  const handleSend = () => {
    onSend();
    onFocusLost();
  };
  const handleRemove = (id: string) => {
    onRemove(id);
    onFocusLost();
  };

  return (
    <div data-queued-messages="" className="mb-sm flex flex-col gap-xs">
      <div className="flex flex-wrap items-center justify-between gap-sm ps-md">
        <p
          id={`${idPrefix}-title`}
          className="font-label text-label leading-label text-on-surface-muted rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
        >
          {isPaused ? t("queuePausedLabel") : t("queueWaitingLabel")}
        </p>
        {/* The first one can't go while it's being changed. */}
        {canSend && messages[0]?.id !== editedId ? (
          <Button
            variant="outline"
            size="lg"
            type="button"
            onClick={handleSend}
            className="rounded-md font-label text-label leading-label text-on-surface motion-reduce:transition-none rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
          >
            <SendHorizontal
              className="size-lg rtl:-scale-x-100"
              aria-hidden="true"
            />
            {t("sendQueuedLabel")}
          </Button>
        ) : null}
      </div>
      <ItemGroup asChild className="max-h-48 gap-xs overflow-y-auto">
        <ol aria-label={t("queuedMessagesLabel")}>
          {messages.map(({ id, text }) => (
            <Item
              key={id}
              asChild
              variant="outline"
              size="xs"
              aria-current={id === editedId ? "true" : undefined}
              className={cn(
                "flex-nowrap gap-sm rounded-md bg-surface-muted py-xs ps-md pe-xs",
                id === editedId ? "border-primary" : "border-border",
              )}
            >
              <li>
                <ItemContent className="min-w-0">
                  <p
                    id={`${idPrefix}-${id}`}
                    className="line-clamp-2 text-start font-body-sm text-body-sm leading-body-sm whitespace-pre-wrap text-on-surface wrap-break-word rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
                  >
                    <DirectedLines
                      text={text}
                      inheritedDir={LOCALE_DIRECTIONS[locale]}
                    />
                  </p>
                </ItemContent>
                <ItemActions className="shrink-0 gap-0">
                  <IconTooltip label={t("editLabel")}>
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      type="button"
                      aria-label={t("editLabel")}
                      aria-describedby={`${idPrefix}-${id}`}
                      onClick={() => onEdit(id)}
                      className="rounded-md text-on-surface-muted hover:bg-surface hover:text-on-surface motion-reduce:transition-none"
                    >
                      <Pencil className="size-lg" aria-hidden="true" />
                    </Button>
                  </IconTooltip>
                  <IconTooltip label={t("removeQueuedLabel")}>
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      type="button"
                      aria-label={t("removeQueuedLabel")}
                      aria-describedby={`${idPrefix}-${id}`}
                      onClick={() => handleRemove(id)}
                      className="rounded-md text-on-surface-muted hover:bg-surface hover:text-on-surface motion-reduce:transition-none"
                    >
                      <X className="size-lg" aria-hidden="true" />
                    </Button>
                  </IconTooltip>
                </ItemActions>
              </li>
            </Item>
          ))}
        </ol>
      </ItemGroup>
    </div>
  );
};
