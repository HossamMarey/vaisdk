"use client";

import { Chat as AiChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";

import { APP_NAME, CHAT_COPY } from "@sahm/i18n";
import type { ChatMessage } from "@sahm/shared";

import { LocaleProvider } from "@/common/components/providers/locale-provider";
import type { Locale } from "@/config/locales.const";
import {
  AiSettingsDialog,
  AiSettingsProvider,
  DemoModeBadge,
  ModelEffortPickers,
  useAiSettings,
} from "@/modules/ai-settings";

import { useChatSelector } from "../hooks/use-chat-selector";
import { useFollowScroll } from "../hooks/use-follow-scroll";
import { createChatTransport } from "../services/chat-transport.service";
import { MessageFoldProvider } from "../store/message-fold-provider";
import { createMessageFoldStore } from "../store/message-fold-store";
import { createMessageQueueStore } from "../store/message-queue-store";
import type { ComposerDraft } from "../types/composer-draft.interface";
import { getAnswerText } from "../utils/get-answer-text.util";
import { hasVisiblePart } from "../utils/has-visible-part.util";
import { markStopped } from "../utils/mark-stopped.util";
import { readAnswerFailure } from "../utils/read-answer-failure.util";
import { AnswerError } from "./answer-error";
import { Composer } from "./composer";
import { MessageList } from "./message-list";
import { QueuedMessages } from "./queued-messages";
import { ScrollToBottomButton } from "./scroll-to-bottom-button";
import { StarterSuggestions } from "./starter-suggestions";

interface ChatScreenProps {
  locale: Locale;
  /** The Conversation the screen opens on. Left out, it opens empty. */
  initialMessages?: ChatMessage[];
}

/**
 * It follows only which Messages there are and how the latest request is going,
 * so text arriving in an Answer doesn't render it again.
 */
const Chat = ({ locale, initialMessages = [] }: ChatScreenProps) => {
  const { settings, isLoaded, getSettings, openDialog } = useAiSettings();
  /** Tells one failure's card from the next, so each starts afresh. */
  const [failureCount, setFailureCount] = useState(0);
  /** A rate limit is retried automatically once, until an Answer gets through. */
  const [hasAutoRetried, setHasAutoRetried] = useState(false);
  const [foldStore] = useState(createMessageFoldStore);
  const [queue] = useState(createMessageQueueStore);
  const [chat] = useState(() => {
    const created: AiChat<ChatMessage> = new AiChat<ChatMessage>({
      messages: initialMessages,
      transport: createChatTransport(getSettings),
      onError: () => setFailureCount((count) => count + 1),
      onFinish: ({ message, isAbort, isError }) => {
        if (!isError) {
          setHasAutoRetried(false);
        }
        if (isAbort) {
          created.messages = markStopped(created.messages, message);
        }
        // Stop or a failure leaves the Queued messages for the person to send.
        if (isAbort || isError) {
          queue.getState().pause();
          return;
        }
        const next = queue.getState().takeNext();

        if (next) {
          void created.sendMessage({ text: next.text });
        }
      },
    });

    return created;
  });
  // Leaving the screen ends the request.
  useEffect(() => () => void chat.stop(), [chat]);
  const status = useChatSelector(chat, (current) => current.status);
  const error = useChatSelector(chat, (current) => current.error);
  const isEmpty = useChatSelector(
    chat,
    ({ messages }) => messages.length === 0,
  );
  const hasVisibleAnswer = useChatSelector(chat, ({ messages }) => {
    const last = messages.at(-1);

    return last?.role === "assistant" && hasVisiblePart(last);
  });
  const { followScroll, areaRef, contentRef } = useFollowScroll(chat);
  // Opening or closing a fold keeps the reader's place, so stop following.
  useEffect(
    () => foldStore.subscribe(followScroll.release),
    [foldStore, followScroll],
  );
  const draftRef = useRef<ComposerDraft>(null);
  const focusComposer = () => draftRef.current?.focus();
  /** Asks for the latest Answer again, dropping whatever arrived of it. */
  const handleRegenerate = () => {
    // Regenerate or Retry goes away with this, so focus needs a new home.
    focusComposer();
    void chat.regenerate();
  };
  const handleAutoRetry = (hasFocus: boolean) => {
    setHasAutoRetried(true);
    if (hasFocus) {
      focusComposer();
    }
    void chat.regenerate();
  };
  const handleSend = (text: string) => {
    // Asked of the Chat itself: an Answer may have ended since the last render.
    if (chat.status === "submitted" || chat.status === "streaming") {
      queue.getState().add(text);
      return;
    }
    setHasAutoRetried(false);
    // The person sent it, so take them to it. A Queued message that sends
    // itself goes through `onFinish`, and leaves them where they are.
    followScroll.resume();
    void chat.sendMessage({ text });
  };
  const handleSendQueued = () => {
    const next = queue.getState().resume();

    if (next) {
      handleSend(next.text);
    }
  };
  const handleNewConversation = () => {
    setHasAutoRetried(false);
    foldStore.reset();
    queue.getState().clear();
    chat.messages = [];
    chat.clearError();
    focusComposer();
  };
  const handleEditMessage = () => {
    const question = chat.messages.findLast(({ role }) => role === "user");

    if (!question) {
      return;
    }
    // Something already typed is left alone.
    if (draftRef.current?.getText().trim() === "") {
      draftRef.current.setText(getAnswerText(question));
    }
    focusComposer();
  };
  const isAnswering = status === "submitted" || status === "streaming";
  const isWaiting = isAnswering && !hasVisibleAnswer;
  const shouldShowSuggestions = isEmpty && !isAnswering;
  const isDemoMode = isLoaded && settings?.mode === "demo";
  const copy = CHAT_COPY[locale];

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
        <div className="relative flex min-h-0 flex-1 flex-col">
          {/* Room for a scrollbar from the start, so its arrival rewraps nothing. */}
          <div
            ref={areaRef}
            data-scroll-area=""
            className="flex-1 overflow-y-auto px-lg py-xl scrollbar-gutter-both sm:px-xl"
          >
            <div
              ref={contentRef}
              className="mx-auto flex min-h-full w-full max-w-message-max-width flex-col"
            >
              <MessageFoldProvider store={foldStore}>
                <MessageList
                  chat={chat}
                  locale={locale}
                  onConnectAi={isDemoMode ? openDialog : undefined}
                  isWaiting={isWaiting}
                  isAnswering={isAnswering}
                  onRegenerate={
                    status === "ready" ? handleRegenerate : undefined
                  }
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
              </MessageFoldProvider>
              {shouldShowSuggestions ? (
                <StarterSuggestions
                  locale={locale}
                  label={copy.starterSuggestionsLabel}
                  onSelect={handleSelectSuggestion}
                />
              ) : null}
            </div>
          </div>
          <ScrollToBottomButton
            followScroll={followScroll}
            locale={locale}
            onFocusLost={focusComposer}
          />
        </div>

        <div className="shrink-0 bg-surface px-lg pt-sm pb-lg sm:px-xl">
          <div className="mx-auto w-full max-w-message-max-width">
            <QueuedMessages
              queue={queue}
              locale={locale}
              isAnswering={isAnswering}
              onSend={handleSendQueued}
              onFocusLost={focusComposer}
            />
            <Composer
              label={copy.composerLabel}
              placeholder={copy.composerPlaceholder}
              sendLabel={copy.sendLabel}
              queueLabel={copy.queueLabel}
              stopLabel={copy.stopLabel}
              isAnswering={isAnswering}
              draftRef={draftRef}
              controls={<ModelEffortPickers locale={locale} />}
              onSend={handleSend}
              onStop={() => void chat.stop()}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export const ChatScreen = (props: ChatScreenProps) => (
  <LocaleProvider locale={props.locale}>
    <AiSettingsProvider>
      <Chat {...props} />
    </AiSettingsProvider>
  </LocaleProvider>
);
