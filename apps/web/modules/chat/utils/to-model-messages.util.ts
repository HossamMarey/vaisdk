import type { ModelMessage } from "ai";

import type { ChatRequestMessage } from "@sahm/shared";

/**
 * The Conversation as the Model gets it: text only. Tool calls, Sources and
 * Reasoning are left out, because Live mode has no tools and a Provider may
 * reject them. So is any Message with no text.
 */
export const toModelMessages = (
  messages: ChatRequestMessage[],
): ModelMessage[] =>
  messages.flatMap(({ role, parts }) => {
    const content = parts.flatMap((part) =>
      part.type === "text" && "text" in part && /\S/.test(String(part.text))
        ? [{ type: "text" as const, text: String(part.text) }]
        : [],
    );

    return content.length > 0 ? [{ role, content }] : [];
  });
