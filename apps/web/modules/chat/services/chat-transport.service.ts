import { DefaultChatTransport } from "ai";

import { API_KEY_HEADER } from "@sahm/shared";
import type { ChatMessage } from "@sahm/shared";

import type { AiSettings } from "@/modules/ai-settings";

import { CHAT_API_PATH } from "../constants/chat.const";

/**
 * Sends the Conversation in the mode the AI settings say, read as each request
 * leaves: Live mode with a saved key, Demo mode otherwise.
 */
export const createChatTransport = (getSettings: () => AiSettings | null) =>
  new DefaultChatTransport<ChatMessage>({
    api: CHAT_API_PATH,
    prepareSendMessagesRequest: ({ messages }) => {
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
