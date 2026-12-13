"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { Chat as AiChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";

import { motionTokens } from "@sahm/brand/motion";
import type { ChatMessage } from "@sahm/shared";

import { LanguageSwitcher } from "@/common/components/features/language-switcher";
import { LocaleProvider } from "@/common/components/providers/locale-provider";
import { TooltipProvider } from "@/common/components/ui/tooltip";
import { useLocale } from "@/common/hooks/use-locale";
import { useReducedMotion } from "@/common/hooks/use-reduced-motion";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";
import {
  AiSettingsDialog,
  AiSettingsProvider,
  DemoModeBadge,
  ModelEffortPickers,
  useAiSettings,
} from "@/modules/ai-settings";
import {
  createMascotSignals,
  IS_MASCOT_ART_READY,
  Mascot,
  MascotSlot,
  type MascotSignals,
  useMascotStage,
} from "@/modules/mascot";

import { useChatSelector } from "../hooks/use-chat-selector";
import { useFind } from "../hooks/use-find";
import { useFollowScroll } from "../hooks/use-follow-scroll";
import { useKeyboardInset } from "../hooks/use-keyboard-inset";
import { useMessageEdit } from "../hooks/use-message-edit";
import { usePublishMascotSignals } from "../hooks/use-publish-mascot-signals";
import { createChatTransport } from "../services/chat-transport.service";
import { keepComposerOpen } from "../services/keep-composer-open.service";
import { sendNextQueued } from "../services/send-next-queued.service";
import { createMessageEditStore } from "../store/message-edit-store";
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
import { EmptyConversationHero } from "./empty-conversation-hero";
import { FindBar } from "./find-bar";
import { FindButton } from "./find-button";
import { MessageList } from "./message-list";
import { QueuedMessages } from "./queued-messages";
import { ScrollToBottomButton } from "./scroll-to-bottom-button";

/** On the composer's top edge, at its inline-end. */
const PERCH_CLASS = "absolute end-lg bottom-full z-10";

interface ChatScreenProps {
  locale: Locale;
  /** The Conversation the screen opens on. Left out, it opens empty. */
  initialMessages?: ChatMessage[];
  /** Where the Mascot is told things. Left out, the screen makes its own. */
  mascotSignals?: MascotSignals;
  /**
   * Whether there is a Mascot. Defaults to whether its art is ready
   * (`IS_MASCOT_ART_READY`); a person can still turn it off in the AI settings.
   */
  isMascotEnabled?: boolean | undefined;
}

/**
 * It follows only which Messages there are and how the latest request is going,
 * so text arriving in an Answer doesn't render it again.
 */
const Chat = ({
  initialMessages = [],
  mascotSignals,
  isMascotEnabled = IS_MASCOT_ART_READY,
}: ChatScreenProps) => {
  // From the provider, not the route: the switcher changes it in place.
  const locale = useLocale();
  const { settings, isLoaded, mascotEnabled, getSettings, openDialog } =
    useAiSettings();
  /** Tells one failure's card from the next, so each starts afresh. */
  const [failureCount, setFailureCount] = useState(0);
  /** A rate limit is retried automatically once, until an Answer gets through. */
  const [hasAutoRetried, setHasAutoRetried] = useState(false);
  const [foldStore] = useState(createMessageFoldStore);
  const [detailsStore] = useState(createMessageFoldStore);
  const [queue] = useState(createMessageQueueStore);
  const [editStore] = useState(createMessageEditStore);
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
        sendNextQueued(created, queue, editStore);
      },
    });

    return created;
  });
  const [openedWith] = useState(() => initialMessages.map(({ id }) => id));
  const [mascot] = useState(() => mascotSignals ?? createMascotSignals());
  usePublishMascotSignals(mascot, chat, locale);
  const mascotStage = useMascotStage();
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
  // Opening or closing a fold keeps the reader's place.
  useEffect(
    () => foldStore.subscribe(followScroll.keepPlace),
    [foldStore, followScroll],
  );
  const draftRef = useRef<ComposerDraft>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  useKeyboardInset(dockRef);
  const focusComposer = () => draftRef.current?.focus();
  const { find, scrollerRef } = useFind({
    chat,
    followScroll,
    foldStore,
    areaRef,
    onFocusLost: focusComposer,
  });
  const editing = useMessageEdit({
    chat,
    queue,
    store: editStore,
    draftRef,
  });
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
    mascot.send();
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
  /** What the composer sends: a new Message, or the one being edited. */
  const handleSubmit = (text: string) => {
    const edit = editStore.getState().edit;

    if (!edit) {
      handleSend(text);
      return;
    }
    // Sending an edited Message is sending one. Saving a Queued message isn't.
    if (edit.target === "sent") {
      mascot.send();
      setHasAutoRetried(false);
      followScroll.resume();
    }
    editing.submit(text);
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
    detailsStore.reset();
    queue.getState().clear();
    editing.cancel();
    chat.messages = [];
    chat.clearError();
    focusComposer();
  };
  /** Edits the question that failed, so sending replaces it. */
  const handleEditQuestion = () => {
    const question = chat.messages.findLast(({ role }) => role === "user");

    if (question) {
      editing.editMessage(question.id);
    }
  };
  /** What Up in the composer brings back. Queued messages aren't Messages yet. */
  const getPrompts = () =>
    chat.messages.filter(({ role }) => role === "user").map(getAnswerText);
  const isAnswering = status === "submitted" || status === "streaming";
  // Until a sent Message's edit is over, nothing else may start an Answer.
  const isEditingSent = editing.edit?.target === "sent";
  const editedQueuedId =
    editing.edit?.target === "queued" ? editing.edit.id : undefined;
  const isWaiting = isAnswering && !hasVisibleAnswer;
  const isHero = isEmpty && !isAnswering;
  const shouldShowMascot = isMascotEnabled && mascotEnabled;
  const [hasLeftHero, setHasLeftHero] = useState(!isHero);
  if (!isHero && !hasLeftHero) {
    setHasLeftHero(true);
  }
  const isDemoMode = isLoaded && settings?.mode === "demo";
  const t = useTranslations("chat");
  const tApp = useTranslations("app");

  const isReducedMotion = useReducedMotion();
  const [seenLocale, setSeenLocale] = useState(locale);
  const [hasFlippedLocale, setHasFlippedLocale] = useState(false);

  if (seenLocale !== locale) {
    setSeenLocale(locale);
    setHasFlippedLocale(true);
  }

  // Alternate the start opacity by direction so repeated switches replay without
  // remounting anything (ADR 0010).
  const isRtl = LOCALE_DIRECTIONS[locale] === "rtl";
  const localeChromeAnimate =
    hasFlippedLocale && !isReducedMotion
      ? { opacity: [isRtl ? 0.64 : 0.65, 1] }
      : { opacity: 1 };
  const localeChromeTransition = isReducedMotion
    ? { duration: 0 }
    : {
        duration: motionTokens.durations.micro,
        ease: motionTokens.easings.standard,
      };

  const handleSelectSuggestion = (prompt: string) => {
    // Suggestions unmount once the Conversation starts, so hand focus to the composer.
    focusComposer();
    handleSend(prompt);
  };

  return (
    <div
      onMouseDown={keepComposerOpen}
      className="flex h-dvh flex-col bg-surface text-on-surface"
    >
      <motion.header
        data-chat-header=""
        initial={false}
        animate={localeChromeAnimate}
        transition={localeChromeTransition}
        className="shrink-0 border-b border-border bg-surface/95 px-lg pb-md backdrop-blur-sm sm:px-xl"
      >
        <div className="mx-auto flex w-full max-w-message-max-width flex-wrap items-center justify-between gap-sm">
          <h1 className="font-display text-heading-md leading-heading-md font-semibold tracking-heading-md text-on-surface rtl:font-display-ar rtl:text-heading-md-ar rtl:leading-heading-md-ar rtl:tracking-heading-md-ar">
            {tApp("name")}
          </h1>
          {/* A phone gives the badge its own line, to keep the buttons by the title. */}
          <div className="empty:hidden max-sm:order-last max-sm:w-full sm:ms-auto">
            <DemoModeBadge />
          </div>
          <div className="flex items-center gap-sm">
            <FindButton find={find} />
            <LanguageSwitcher />
            <AiSettingsDialog hasMascot={isMascotEnabled} />
          </div>
        </div>
      </motion.header>

      <main className="flex min-h-0 flex-1 flex-col">
        <FindBar find={find} locale={locale} />
        <motion.div
          data-locale-chrome=""
          initial={false}
          animate={localeChromeAnimate}
          transition={localeChromeTransition}
          className="relative flex min-h-0 flex-1 flex-col"
        >
          {/* Room for a scrollbar from the start, so its arrival rewraps nothing. */}
          <div
            ref={areaRef}
            data-scroll-area=""
            // The bottom keeps the last lines clear of the Mascot.
            className="flex-1 overflow-y-auto px-lg pt-xl pb-3xl scrollbar-gutter-both sm:px-xl"
            // No scroll anchoring of the browser's: the virtualised list keeps
            // the reader's place, and both would move it twice.
            style={{ overflowAnchor: "none" }}
          >
            <div
              ref={contentRef}
              className="mx-auto flex min-h-full w-full max-w-message-max-width flex-col"
            >
              {isHero ? (
                <EmptyConversationHero
                  locale={locale}
                  title={t("welcomeTitle")}
                  subtitle={t("welcomeSubtitle")}
                  suggestionsLabel={t("starterSuggestionsLabel")}
                  mascot={mascot}
                  mascotStage={mascotStage}
                  isMascotEnabled={shouldShowMascot}
                  isInitialHero={!hasLeftHero}
                  onSelectSuggestion={handleSelectSuggestion}
                />
              ) : (
                <MessageFoldProvider
                  store={foldStore}
                  detailsStore={detailsStore}
                >
                  <MessageList
                    chat={chat}
                    openedWith={openedWith}
                    followScroll={followScroll}
                    scrollerRef={scrollerRef}
                    locale={locale}
                    onConnectAi={isDemoMode ? openDialog : undefined}
                    isWaiting={isWaiting}
                    isAnswering={isAnswering}
                    onRegenerate={
                      status === "ready" && !isEditingSent
                        ? handleRegenerate
                        : undefined
                    }
                    onEdit={editing.editMessage}
                  >
                    {status === "error" ? (
                      <AnswerError
                        key={failureCount}
                        failure={readAnswerFailure(error)}
                        onRetry={isEditingSent ? undefined : handleRegenerate}
                        onAutoRetry={
                          hasAutoRetried || isEditingSent
                            ? undefined
                            : handleAutoRetry
                        }
                        onCancelRetry={focusComposer}
                        onNewConversation={handleNewConversation}
                        onEditMessage={handleEditQuestion}
                      />
                    ) : null}
                  </MessageList>
                </MessageFoldProvider>
              )}
            </div>
          </div>
          <ScrollToBottomButton
            followScroll={followScroll}
            onFocusLost={focusComposer}
          />
        </motion.div>

        <div
          ref={dockRef}
          data-composer-dock=""
          className="shrink-0 bg-surface px-lg pt-sm sm:px-xl"
        >
          <div className="mx-auto w-full max-w-message-max-width">
            <QueuedMessages
              queue={queue}
              canSend={!isAnswering && !isEditingSent}
              editedId={editedQueuedId}
              onSend={handleSendQueued}
              onEdit={editing.editQueued}
              onRemove={editing.removeQueued}
              onFocusLost={focusComposer}
            />
            <Composer
              label={t("composerLabel")}
              placeholder={t("composerPlaceholder")}
              sendLabel={t("sendLabel")}
              queueLabel={t("queueLabel")}
              stopLabel={t("stopLabel")}
              isAnswering={isAnswering}
              draftRef={draftRef}
              mascot={mascot}
              topEdge={
                // In the server's HTML too: until the settings are read, one
                // turned off is hidden by CSS (`MascotPreferenceScript`).
                shouldShowMascot ? (
                  <MascotSlot
                    stage={mascotStage}
                    placement="perched"
                    signals={mascot}
                    isOccupied={!isHero}
                    mascotClassName={PERCH_CLASS}
                    className="contents"
                  />
                ) : null
              }
              edit={
                editing.edit
                  ? {
                      title: isEditingSent
                        ? t("editingMessageLabel")
                        : t("editingQueuedLabel"),
                      saveLabel: isEditingSent ? undefined : t("saveEditLabel"),
                      cancelLabel: t("cancelEditLabel"),
                      onCancel: editing.cancel,
                    }
                  : undefined
              }
              controls={<ModelEffortPickers locale={locale} />}
              getPrompts={getPrompts}
              onSend={handleSubmit}
              onStop={() => void chat.stop()}
            />
          </div>
        </div>
      </main>
      {/* The one Mascot, drawn into whichever slot it stands in. */}
      {shouldShowMascot ? (
        <Mascot stage={mascotStage} signals={mascot} className={PERCH_CLASS} />
      ) : null}
    </div>
  );
};

export const ChatScreen = (props: ChatScreenProps) => (
  <LocaleProvider locale={props.locale}>
    <TooltipProvider>
      <AiSettingsProvider>
        <Chat {...props} />
      </AiSettingsProvider>
    </TooltipProvider>
  </LocaleProvider>
);
