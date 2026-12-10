import type { UIDataTypes, UIMessage } from "ai";

import type { WebSearchInput, WebSearchResult } from "./tool-call.schema";

/** The tools a Tool call can use, by name. */
export type ChatTools = {
  webSearch: { input: WebSearchInput; output: WebSearchResult };
};

/**
 * One Message in the AI SDK's UI message format. A Tool call arrives as a
 * `tool-webSearch` part, and each of its Sources also as a `source-url` part.
 */
export type ChatMessage = UIMessage<unknown, UIDataTypes, ChatTools>;
