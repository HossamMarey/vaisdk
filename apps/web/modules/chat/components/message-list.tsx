import { useTranslations } from "next-intl";
import type { Chat } from "@ai-sdk/react";
import type { ReactNode, Ref } from "react";
import { useShallow } from "zustand/react/shallow";

import type { ChatMessage } from "@sahm/shared";

import { useDocumentHidden } from "@/common/hooks/use-document-hidden";
import type { Locale } from "@/config/locales.const";

import { useChatSelector } from "../hooks/use-chat-selector";
import { useMessageEntrance } from "../hooks/use-message-entrance";
import type { FollowScroll } from "../services/follow-scroll.service";
import type { MessageScroller } from "../types/message-scroller.interface";
import { getAnswerEnd } from "../utils/get-answer-end.util";
import { hasVisiblePart } from "../utils/has-visible-part.util";
import { AnswerActions } from "./answer-actions";
import { ConversationMessage } from "./conversation-message";
import { VirtualMessageList } from "./virtual-message-list";

interface MessageListProps {
  chat: Chat<ChatMessage>;
  /** The Messages the screen opened with, which never animate in. */
  openedWith: string[];
  followScroll: FollowScroll;
  /** For taking the Conversation to a Message that isn't drawn. */
  scrollerRef: Ref<MessageScroller>;
  locale: Locale;
  /** Shown on a sample Answer's note in Demo mode only. */
  onConnectAi?: (() => void) | undefined;
  isWaiting: boolean;
  /** While true, the last Message, if it's an Answer, is still streaming. */
  isAnswering: boolean;
  /** Left out when there is nothing to regenerate. */
  onRegenerate?: (() => void) | undefined;
  /** Edits one of the person's Messages. */
  onEdit: (messageId: string) => void;
  /** Shown after the last Message, such as an error. */
  children?: ReactNode;
}

/**
 * An Answer is there to be seen once something of it has arrived, or once it
 * has ended early, which its label says.
 */
const isShownAnswer = (message: ChatMessage): boolean =>
  hasVisiblePart(message) || getAnswerEnd(message) !== undefined;

/** The Conversation. Text arriving in a Message doesn't render this again. */
export const MessageList = ({
  chat,
  openedWith,
  followScroll,
  scrollerRef,
  locale,
  onConnectAi,
  isWaiting,
  isAnswering,
  onRegenerate,
  onEdit,
  children,
}: MessageListProps) => {
  const t = useTranslations("chat");
  // An Answer that has only just started has nothing to show yet.
  const messageIds = useChatSelector(
    chat,
    useShallow(({ messages }) =>
      messages
        .filter((message) => message.role === "user" || isShownAnswer(message))
        .map((message) => message.id),
    ),
  );
  /** Unset when the last Message has no Answer to be seen. */
  const latestAnswerId = useChatSelector(chat, ({ messages }) => {
    const last = messages.at(-1);

    return last?.role === "assistant" && isShownAnswer(last)
      ? last.id
      : undefined;
  });
  const shouldAnimateEnter = useMessageEntrance(messageIds, openedWith);
  const isTabHidden = useDocumentHidden();

  if (messageIds.length === 0 && !isWaiting) {
    return (
      <div className="my-auto flex flex-col items-start gap-sm py-2xl">
        <h2 className="font-display text-heading-lg leading-heading-lg font-semibold tracking-heading-lg text-on-surface rtl:font-display-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar">
          {t("welcomeTitle")}
        </h2>
        <p className="text-body-md leading-body-md text-on-surface-muted rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar">
          {t("welcomeSubtitle")}
        </p>
      </div>
    );
  }

  return (
    <div
      data-tab-hidden={isTabHidden ? "" : undefined}
      className="flex flex-1 flex-col gap-xl"
    >
      {messageIds.length > 0 ? (
        <VirtualMessageList
          ids={messageIds}
          followScroll={followScroll}
          scrollerRef={scrollerRef}
          renderMessage={(id) => {
            const isLatest = id === latestAnswerId;

            return (
              <ConversationMessage
                chat={chat}
                id={id}
                locale={locale}
                onConnectAi={onConnectAi}
                isStreaming={isLatest && isAnswering}
                shouldAnimateEnter={shouldAnimateEnter(id)}
                onRegenerate={isLatest ? onRegenerate : undefined}
                onEdit={onEdit}
              />
            );
          }}
        />
      ) : null}
      {onRegenerate && !latestAnswerId ? (
        <AnswerActions onRegenerate={onRegenerate} />
      ) : null}
      {isWaiting ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-sm py-sm text-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
        >
          <span aria-hidden="true" className="inline-flex items-center gap-xs">
            <span className="size-1.5 animate-pulse rounded-full bg-primary motion-reduce:animate-none" />
            <span className="size-1.5 animate-pulse rounded-full bg-primary/60 motion-reduce:animate-none" />
            <span className="size-1.5 animate-pulse rounded-full bg-primary/35 motion-reduce:animate-none" />
          </span>
          <span>{t("waitingLabel")}</span>
        </div>
      ) : null}
      {children}
    </div>
  );
};
