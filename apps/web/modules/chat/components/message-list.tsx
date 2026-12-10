import type { ReactNode } from "react";

import type { ChatMessage } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";

import { getAnswerText } from "../utils/get-answer-text.util";
import { AnswerActions } from "./answer-actions";
import { MessageItem } from "./message-item";

interface MessageListProps {
  messages: ChatMessage[];
  locale: Locale;
  userMessageLabel: string;
  answerLabel: string;
  demoNote: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  waitingLabel: string;
  copyLabel: string;
  copiedLabel: string;
  regenerateLabel: string;
  isWaiting: boolean;
  /** While true, the last Message, if it's an Answer, is still streaming. */
  isAnswering: boolean;
  /** Left out when there is nothing to regenerate. */
  onRegenerate?: (() => void) | undefined;
  /** Shown after the last Message, such as an error. */
  children?: ReactNode;
}

const hasVisibleParts = (message: ChatMessage): boolean =>
  message.role === "user" ||
  message.parts.some((part) =>
    part.type === "text" ? part.text.length > 0 : part.type !== "step-start",
  );

export const MessageList = ({
  messages,
  locale,
  userMessageLabel,
  answerLabel,
  demoNote,
  welcomeTitle,
  welcomeSubtitle,
  waitingLabel,
  copyLabel,
  copiedLabel,
  regenerateLabel,
  isWaiting,
  isAnswering,
  onRegenerate,
  children,
}: MessageListProps) => {
  const visibleMessages = messages.filter(hasVisibleParts);
  const lastMessage = messages.at(-1);
  /** Unset after stopping before any text: there is no Answer to be seen. */
  const latestAnswerId =
    lastMessage?.role === "assistant" && hasVisibleParts(lastMessage)
      ? lastMessage.id
      : undefined;
  const actionLabels = { copyLabel, copiedLabel, regenerateLabel };

  if (visibleMessages.length === 0 && !isWaiting) {
    return (
      <div className="my-auto flex flex-col items-start gap-sm py-2xl">
        <h2 className="font-display text-heading-lg leading-heading-lg font-semibold tracking-heading-lg text-on-surface rtl:font-display-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar">
          {welcomeTitle}
        </h2>
        <p className="text-body-md leading-body-md text-on-surface-muted rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar">
          {welcomeSubtitle}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-xl">
      {visibleMessages.map((message) => {
        if (message.role === "user") {
          return (
            <MessageItem
              key={message.id}
              message={message}
              locale={locale}
              label={userMessageLabel}
              demoNote={demoNote}
            />
          );
        }
        const isLatest = message.id === latestAnswerId;
        const isStreaming = isLatest && isAnswering;

        return (
          <div key={message.id} className="flex flex-col gap-xs">
            <MessageItem
              message={message}
              locale={locale}
              label={answerLabel}
              demoNote={demoNote}
              isStreaming={isStreaming}
            />
            {isStreaming ? null : (
              <AnswerActions
                {...actionLabels}
                text={getAnswerText(message)}
                onRegenerate={isLatest ? onRegenerate : undefined}
              />
            )}
          </div>
        );
      })}
      {onRegenerate && !latestAnswerId ? (
        <AnswerActions {...actionLabels} onRegenerate={onRegenerate} />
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
          <span>{waitingLabel}</span>
        </div>
      ) : null}
      {children}
    </div>
  );
};
