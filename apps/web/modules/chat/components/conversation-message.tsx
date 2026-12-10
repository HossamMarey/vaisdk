import type { Chat } from "@ai-sdk/react";
import { memo } from "react";

import { CHAT_COPY } from "@sahm/i18n";
import type { ChatMessage } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";

import { useChatSelector } from "../hooks/use-chat-selector";
import { getAnswerEnd } from "../utils/get-answer-end.util";
import { getAnswerText } from "../utils/get-answer-text.util";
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

  // Gone, as when Regenerate drops an Answer, before the list has caught up.
  if (!message) {
    return null;
  }
  if (message.role === "user") {
    return (
      <div className="flex flex-col gap-xs">
        <MessageItem message={message} locale={locale} />
        <UserMessageActions
          chat={chat}
          messageId={id}
          locale={locale}
          onEdit={onEdit}
        />
      </div>
    );
  }
  const copy = CHAT_COPY[locale];
  const end = getAnswerEnd(message);
  const endLabels = { stopped: copy.stoppedLabel, "cut-off": copy.cutOffLabel };

  return (
    <div className="flex flex-col gap-xs">
      {hasVisiblePart(message) ? (
        <MessageItem
          message={message}
          locale={locale}
          onConnectAi={onConnectAi}
          isStreaming={isStreaming}
        />
      ) : null}
      {isStreaming ? null : (
        <AnswerActions
          locale={locale}
          text={getAnswerText(message)}
          onRegenerate={onRegenerate}
        >
          {end ? <AnswerEndLabel end={end} label={endLabels[end]} /> : null}
        </AnswerActions>
      )}
    </div>
  );
});
