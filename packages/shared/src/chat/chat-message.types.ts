import type { UIDataTypes, UIMessage } from "ai";

import type { ErrorCode } from "../ai/error-code.const";
import type { WebSearchInput, WebSearchResult } from "./tool-call.schema";

/** The tools a Tool call can use, by name. */
export type ChatTools = {
  webSearch: { input: WebSearchInput; output: WebSearchResult };
};

/** What travels beside a Message's parts, never inside its text. */
export interface ChatMessageMetadata {
  /**
   * True on an Answer in Demo mode whose Scripted answer wasn't written for the
   * question, so the person is told it's a sample.
   */
  isSampleAnswer?: boolean;
  /** Set on an Answer the person stopped. */
  errorCode?: Extract<ErrorCode, "aborted">;
  /** Set on an Answer that hit the output limit before it was complete. */
  isCutOff?: boolean;
}

/**
 * One Message in the AI SDK's UI message format. A Tool call arrives as a
 * `tool-webSearch` part, and each of its Sources also as a `source-url` part.
 */
export type ChatMessage = UIMessage<
  ChatMessageMetadata,
  UIDataTypes,
  ChatTools
>;
