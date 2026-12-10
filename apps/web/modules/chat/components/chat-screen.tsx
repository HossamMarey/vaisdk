"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";

import { APP_NAME, CHAT_COPY } from "@sahm/i18n";
import type { ChatMessage } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";

import { CHAT_API_PATH } from "../constants/chat.const";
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
  const { messages, sendMessage, status } = useChat<ChatMessage>({
    transport: TRANSPORT,
  });
  const isAnswering = status === "submitted" || status === "streaming";
  const copy = CHAT_COPY[locale];

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-message-max-width flex-col gap-lg p-lg">
      <h1 className="text-heading-md font-semibold">{APP_NAME[locale]}</h1>
      <MessageList
        messages={messages}
        userMessageLabel={copy.userMessageLabel}
        answerLabel={copy.answerLabel}
        demoNote={copy.demoNote}
      />
      <Composer
        label={copy.composerLabel}
        placeholder={copy.composerPlaceholder}
        sendLabel={copy.sendLabel}
        isAnswering={isAnswering}
        onSend={(text) => void sendMessage({ text })}
      />
    </main>
  );
};
