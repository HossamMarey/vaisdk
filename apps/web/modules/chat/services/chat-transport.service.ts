import { DefaultChatTransport } from "ai";

import { API_KEY_HEADER } from "@sahm/shared";
import type { ChatMessage } from "@sahm/shared";

import type { AiSettings } from "@/modules/ai-settings";

import { CHAT_API_PATH } from "../constants/chat.const";

/** Reasoning is only for the person to read, so it never leaves the browser. */
const dropReasoning = (messages: ChatMessage[]): ChatMessage[] =>
  messages.map((message) => ({
    ...message,
    parts: message.parts.filter((part) => part.type !== "reasoning"),
  }));

/**
 * Sends the Conversation in the mode the AI settings say, read as each request
 * leaves: Live mode with a saved key, Demo mode otherwise.
 */
export const createChatTransport = (getSettings: () => AiSettings | null) =>
  new DefaultChatTransport<ChatMessage>({
    api: CHAT_API_PATH,
    prepareSendMessagesRequest: (options) => {
      const messages = dropReasoning(options.messages);
      const settings = getSettings();

      if (settings?.mode !== "live") {
        return { body: { mode: "demo", messages } };
      }
      const { provider, model, effort, apiKey } = settings;

      return {
        body: { mode: "live", provider, model, effort, messages },
        headers: { [API_KEY_HEADER]: apiKey },
      };
    },
  });
