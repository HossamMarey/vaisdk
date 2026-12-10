"use client";

import { useChat } from "@ai-sdk/react";
import { useRef, useState } from "react";

import { AI_SETTINGS_COPY, APP_NAME, CHAT_COPY } from "@sahm/i18n";
import type { ChatMessage } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";
import {
  AiSettingsDialog,
  AiSettingsProvider,
  DemoModeBadge,
  ModelEffortPickers,
  useAiSettings,
} from "@/modules/ai-settings";

import { createChatTransport } from "../services/chat-transport.service";
import { getAnswerText } from "../utils/get-answer-text.util";
import { hasVisiblePart } from "../utils/has-visible-part.util";
import { markStopped } from "../utils/mark-stopped.util";
import { readAnswerFailure } from "../utils/read-answer-failure.util";
import { AnswerError } from "./answer-error";
import { Composer } from "./composer";
import type { ComposerHandle } from "./composer";
import { MessageList } from "./message-list";
import { StarterSuggestions } from "./starter-suggestions";

interface ChatScreenProps {
  locale: Locale;
}

const Chat = ({ locale }: ChatScreenProps) => {
  const { settings, isLoaded, getSettings, openDialog } = useAiSettings();
  const [transport] = useState(() => createChatTransport(getSettings));
  /** Tells one failure's card from the next, so each starts afresh. */
  const [failureCount, setFailureCount] = useState(0);
  /** A rate limit is retried automatically once, until an Answer gets through. */
  const [hasAutoRetried, setHasAutoRetried] = useState(false);
  const {
    messages,
    setMessages,
    sendMessage,
    regenerate,
    status,
    stop,
    error,
    clearError,
  } = useChat<ChatMessage>({
    transport,
    onError: () => setFailureCount((count) => count + 1),
    onFinish: ({ message, isAbort, isError }) => {
      if (!isError) {
        setHasAutoRetried(false);
      }
      if (isAbort) {
        setMessages((current) => markStopped(current, message));
      }
    },
  });
  const composerRef = useRef<ComposerHandle>(null);
  const composerInputRef = useRef<HTMLTextAreaElement>(null);
  const focusComposer = () => composerInputRef.current?.focus();
  /** Asks for the latest Answer again, dropping whatever arrived of it. */
  const handleRegenerate = () => {
    // Regenerate or Retry goes away with this, so focus needs a new home.
    focusComposer();
    void regenerate();
  };
  const handleAutoRetry = (hasFocus: boolean) => {
    setHasAutoRetried(true);
    if (hasFocus) {
      focusComposer();
    }
    void regenerate();
  };
  const handleSend = (text: string) => {
    setHasAutoRetried(false);
    void sendMessage({ text });
  };
  const handleNewConversation = () => {
    setHasAutoRetried(false);
    setMessages([]);
    clearError();
    focusComposer();
  };
  const handleEditMessage = () => {
    const question = messages.findLast(({ role }) => role === "user");

    if (question) {
      composerRef.current?.offerDraft(getAnswerText(question));
    }
  };
  const isAnswering = status === "submitted" || status === "streaming";
  const lastMessage = messages.at(-1);
  const hasVisibleAnswer =
    lastMessage?.role === "assistant" && hasVisiblePart(lastMessage);
  const isWaiting = isAnswering && !hasVisibleAnswer;
  const shouldShowSuggestions = messages.length === 0 && !isAnswering;
  const isDemoMode = isLoaded && settings?.mode === "demo";
  const copy = CHAT_COPY[locale];
  const aiSettingsCopy = AI_SETTINGS_COPY[locale];

  const handleSelectSuggestion = (prompt: string) => {
    // Suggestions unmount once the Conversation starts, so hand focus to the composer.
    focusComposer();
    handleSend(prompt);
  };

  return (
    <div className="flex h-dvh flex-col bg-surface text-on-surface">
      <header className="shrink-0 border-b border-border bg-surface/95 px-lg py-md backdrop-blur-sm sm:px-xl">
        <div className="mx-auto flex w-full max-w-message-max-width flex-wrap items-center justify-between gap-sm">
          <h1 className="font-display text-heading-md leading-heading-md font-semibold tracking-heading-md text-on-surface rtl:font-display-ar rtl:text-heading-md-ar rtl:leading-heading-md-ar rtl:tracking-heading-md-ar">
            {APP_NAME[locale]}
          </h1>
          <div className="flex flex-wrap items-center justify-end gap-sm">
            <DemoModeBadge locale={locale} />
            <AiSettingsDialog locale={locale} />
          </div>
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
              reasoningLabel={copy.reasoningLabel}
              stoppedLabel={copy.stoppedLabel}
              cutOffLabel={copy.cutOffLabel}
              connectAiLabel={aiSettingsCopy.connectAiLabel}
              onConnectAi={isDemoMode ? openDialog : undefined}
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
                  key={failureCount}
                  failure={readAnswerFailure(error)}
                  locale={locale}
                  onRetry={handleRegenerate}
                  onAutoRetry={hasAutoRetried ? undefined : handleAutoRetry}
                  onCancelRetry={focusComposer}
                  onNewConversation={handleNewConversation}
                  onEditMessage={handleEditMessage}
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
              ref={composerRef}
              label={copy.composerLabel}
              placeholder={copy.composerPlaceholder}
              sendLabel={copy.sendLabel}
              stopLabel={copy.stopLabel}
              isAnswering={isAnswering}
              inputRef={composerInputRef}
              controls={<ModelEffortPickers locale={locale} />}
              onSend={handleSend}
              onStop={() => void stop()}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export const ChatScreen = ({ locale }: ChatScreenProps) => (
  <AiSettingsProvider>
    <Chat locale={locale} />
  </AiSettingsProvider>
);
