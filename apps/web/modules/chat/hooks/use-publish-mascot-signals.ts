import type { Chat } from "@ai-sdk/react";
import { useEffect, useLayoutEffect, useRef } from "react";

import type { ChatMessage } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";
import type { MascotSignals } from "@/modules/mascot";

import { publishConversationSignals } from "../services/publish-conversation-signals.service";

/**
 * Tells the Mascot of the Conversation and of each UI locale switch. The
 * composer tells it of itself.
 */
export const usePublishMascotSignals = (
  signals: MascotSignals,
  chat: Chat<ChatMessage>,
  locale: Locale,
): void => {
  // Before the first paint, so the Mascot starts as the Conversation stands.
  useLayoutEffect(
    () => publishConversationSignals(chat, signals),
    [chat, signals],
  );

  const shownLocaleRef = useRef(locale);

  useEffect(() => {
    // Not on the first render, which switched nothing.
    if (shownLocaleRef.current !== locale) {
      shownLocaleRef.current = locale;
      signals.flip();
    }
  }, [locale, signals]);
};
