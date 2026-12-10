/** Placeholder the package's first test checks. */
export const PACKAGE_NAME = "@sahm/shared";

export type {
  ChatMessage,
  ChatMessageMetadata,
  ChatTools,
} from "./chat/chat-message.types";
export { MAX_CHAT_REQUEST_BYTES } from "./chat/chat-request.const";
export {
  chatRequestMessageSchema,
  chatRequestSchema,
  type ChatRequest,
  type ChatRequestMessage,
} from "./chat/chat-request.schema";
export type {
  ChatRequestError,
  ChatRequestErrorResponse,
} from "./chat/chat-request.types";
export { sourceSchema, type Source } from "./chat/source.schema";
export {
  STARTER_PROMPTS,
  STARTER_SUGGESTIONS,
  type StarterSuggestion,
} from "./chat/starter-suggestions.const";
export {
  webSearchInputSchema,
  webSearchResultSchema,
  type WebSearchInput,
  type WebSearchResult,
} from "./chat/tool-call.schema";
export {
  formatContrastRatio,
  getContrastRating,
  getContrastRatio,
  getRelativeLuminance,
  type ContrastRating,
} from "./contrast.util";
