import type { Chat } from "@ai-sdk/react";
import { memo, useMemo } from "react";

import { CHAT_COPY } from "@sahm/i18n";
import type { ChatMessage } from "@sahm/shared";

import {
  Message,
  MessageContent,
  MessageFooter,
} from "@/common/components/ui/message";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import { useChatSelector } from "../hooks/use-chat-selector";
import { getAnswerEnd } from "../utils/get-answer-end.util";
import { getAnswerText } from "../utils/get-answer-text.util";
import { getPartDirs } from "../utils/get-part-dirs.util";
import { hasVisiblePart } from "../utils/has-visible-part.util";
import { AnswerActions } from "./answer-actions";
import { AnswerEndLabel } from "./answer-end-label";
import { MessageItem } from "./message-item";
import { UserMessageActions } from "./user-message-actions";

interface ConversationMessageProps {
  chat: Chat<ChatMessage>;
  id: string;
  locale: Locale;
  /** Shown on a sample Answer's note in Demo mode only. */
  onConnectAi?: (() => void) | undefined;
  /** While true, this is an Answer that is still streaming. */
  isStreaming: boolean;
  /** Left out when this Message can't be regenerated. */
  onRegenerate?: (() => void) | undefined;
  /** Edits one of the person's Messages. */
  onEdit: (messageId: string) => void;
}

/**
 * One Message of the Conversation, and what goes under it. It follows its own Message, so arriving text renders only the Answer it
 * belongs to.
 */
export const ConversationMessage = memo(function ConversationMessage({
  chat,
  id,
  locale,
  onConnectAi,
  isStreaming,
  onRegenerate,
  onEdit,
}: ConversationMessageProps) {
  const message = useChatSelector(chat, ({ messages }) =>
    messages.find((candidate) => candidate.id === id),
  );

  // An Answer starts in the direction of the Message it answers.
  const previous = useChatSelector(chat, ({ messages }) => {
    const index = messages.findIndex((candidate) => candidate.id === id);

    return index > 0 ? messages[index - 1] : undefined;
  });
  const inheritedDir = useMemo(
    () =>
      previous?.role === "user"
        ? getPartDirs(previous, LOCALE_DIRECTIONS[locale]).end
        : LOCALE_DIRECTIONS[locale],
    [previous, locale],
  );

  // Gone, as when Regenerate drops an Answer, before the list has caught up.
  if (!message) {
    return null;
  }
  if (message.role === "user") {
    return (
      <Message align="end">
        <MessageContent className="gap-xs">
          <MessageItem message={message} locale={locale} />
          <MessageFooter className="w-full px-0">
            <UserMessageActions
              chat={chat}
              messageId={id}
              locale={locale}
              onEdit={onEdit}
            />
          </MessageFooter>
        </MessageContent>
      </Message>
    );
  }
  const copy = CHAT_COPY[locale];
  const end = getAnswerEnd(message);
  const endLabels = { stopped: copy.stoppedLabel, "cut-off": copy.cutOffLabel };

  return (
    <Message align="start">
      <MessageContent className="gap-xs">
        {hasVisiblePart(message) ? (
          <MessageItem
            message={message}
            locale={locale}
            inheritedDir={inheritedDir}
            onConnectAi={onConnectAi}
            isStreaming={isStreaming}
          />
        ) : null}
        {isStreaming ? null : (
          <MessageFooter className="px-0 empty:hidden">
            <AnswerActions
              locale={locale}
              text={getAnswerText(message)}
              onRegenerate={onRegenerate}
            >
              {end ? <AnswerEndLabel end={end} label={endLabels[end]} /> : null}
            </AnswerActions>
          </MessageFooter>
        )}
      </MessageContent>
    </Message>
  );
});
