"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useRef } from "react";

import { APP_NAME, CHAT_COPY } from "@sahm/i18n";
import type { ChatMessage } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";

import { CHAT_API_PATH } from "../constants/chat.const";
import { hasVisiblePart } from "../utils/has-visible-part.util";
import { AnswerError } from "./answer-error";
import { Composer } from "./composer";
import { MessageList } from "./message-list";
import { StarterSuggestions } from "./starter-suggestions";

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
  /** Asks for the latest Answer again, dropping whatever arrived of it. */
  const handleRegenerate = () => {
    // Regenerate or Retry goes away with this, so focus needs a new home.
    composerInputRef.current?.focus();
    void regenerate();
  };
  const isAnswering = status === "submitted" || status === "streaming";
  const lastMessage = messages.at(-1);
  const hasVisibleAnswer =
    lastMessage?.role === "assistant" && hasVisiblePart(lastMessage);
  const isWaiting = isAnswering && !hasVisibleAnswer;
  const shouldShowSuggestions = messages.length === 0 && !isAnswering;
  const copy = CHAT_COPY[locale];

  const handleSelectSuggestion = (prompt: string) => {
    // Suggestions unmount once the Conversation starts, so hand focus to the composer.
    composerInputRef.current?.focus();
    void sendMessage({ text: prompt });
  };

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
                  onRetry={handleRegenerate}
                />
              ) : null}
            </MessageList>
            {shouldShowSuggestions ? (
              <StarterSuggestions
                locale={locale}
                label={copy.starterSuggestionsLabel}
                onSelect={handleSelectSuggestion}
              />
            ) : null}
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
