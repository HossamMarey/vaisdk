"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useRef } from "react";

import { APP_NAME, CHAT_COPY } from "@sahm/i18n";
import type { ChatMessage } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";

import { CHAT_API_PATH } from "../constants/chat.const";
import { AnswerError } from "./answer-error";
import { Composer } from "./composer";
import { MessageList } from "./message-list";

/** Every Conversation is in Demo mode until there is an API key to use. */
const TRANSPORT = new DefaultChatTransport<ChatMessage>({
  api: CHAT_API_PATH,
  body: { mode: "demo" },
});

interface ChatScreenProps {
  locale: Locale;
}

export const ChatScreen = ({ locale }: ChatScreenProps) => {
  const { messages, sendMessage, regenerate, status, stop } =
    useChat<ChatMessage>({ transport: TRANSPORT });
  const composerInputRef = useRef<HTMLTextAreaElement>(null);
  const handleRegenerate = () => {
    // The button goes away with the old Answer, so focus needs a new home.
    composerInputRef.current?.focus();
    void regenerate();
  };
  const isAnswering = status === "submitted" || status === "streaming";
  const lastMessage = messages.at(-1);
  const hasVisibleAnswerPart =
    lastMessage?.role === "assistant" &&
    lastMessage.parts.some((part) =>
      part.type === "text" ? part.text.length > 0 : part.type !== "step-start",
    );
  const isWaiting = isAnswering && !hasVisibleAnswerPart;
  const copy = CHAT_COPY[locale];

  return (
    <div className="flex h-dvh flex-col bg-surface text-on-surface">
      <header className="shrink-0 border-b border-border bg-surface/95 px-lg py-md backdrop-blur-sm sm:px-xl">
        <div className="mx-auto flex w-full max-w-message-max-width items-center justify-between">
          <h1 className="font-display text-heading-md leading-heading-md font-semibold tracking-heading-md text-on-surface rtl:font-display-ar rtl:text-heading-md-ar rtl:leading-heading-md-ar rtl:tracking-heading-md-ar">
            {APP_NAME[locale]}
          </h1>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-lg py-xl sm:px-xl">
          <div className="mx-auto flex min-h-full w-full max-w-message-max-width flex-col">
            <MessageList
              messages={messages}
              locale={locale}
              userMessageLabel={copy.userMessageLabel}
              answerLabel={copy.answerLabel}
              demoNote={copy.demoNote}
              welcomeTitle={copy.welcomeTitle}
              welcomeSubtitle={copy.welcomeSubtitle}
              waitingLabel={copy.waitingLabel}
              copyLabel={copy.copyLabel}
              copiedLabel={copy.copiedLabel}
              regenerateLabel={copy.regenerateLabel}
              isWaiting={isWaiting}
              isAnswering={isAnswering}
              onRegenerate={status === "ready" ? handleRegenerate : undefined}
            >
              {status === "error" ? (
                <AnswerError
                  message={copy.errorMessage}
                  retryLabel={copy.retryLabel}
                  // Drops what arrived of the failed Answer and asks again.
                  onRetry={() => void regenerate()}
                />
              ) : null}
            </MessageList>
          </div>
        </div>

        <div className="shrink-0 bg-surface px-lg pt-sm pb-lg sm:px-xl">
          <div className="mx-auto w-full max-w-message-max-width">
            <Composer
              label={copy.composerLabel}
              placeholder={copy.composerPlaceholder}
              sendLabel={copy.sendLabel}
              stopLabel={copy.stopLabel}
              isAnswering={isAnswering}
              inputRef={composerInputRef}
              onSend={(text) => void sendMessage({ text })}
              onStop={() => void stop()}
            />
          </div>
        </div>
      </main>
    </div>
  );
};
