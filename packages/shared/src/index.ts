/** Placeholder the package's first test checks. */
export const PACKAGE_NAME = "@sahm/shared";

export { API_KEY_HEADER } from "./ai/api-key.const";
export { DEFAULT_EFFORT, EFFORTS, type Effort } from "./ai/effort.const";
export {
  DEFAULT_RETRY_AFTER_SECONDS,
  ERROR_CODES,
  type ErrorCode,
  type ProviderErrorCode,
} from "./ai/error-code.const";
export {
  errorResponseSchema,
  type ErrorResponse,
} from "./ai/error-response.schema";
export { findModel, isProviderId } from "./ai/find-model.util";
export {
  keyCheckRequestSchema,
  keyCheckResponseSchema,
  type KeyCheckRequest,
  type KeyCheckResponse,
} from "./ai/key-check.schema";
export { PROVIDERS, type ProviderId } from "./ai/provider.const";
export type { ModelInfo, ProviderInfo } from "./ai/provider.types";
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
export {
  detectDir,
  getDirLang,
  SETTLING_WORD_COUNT,
  settleDir,
  settleLineDir,
  type TextDir,
} from "./direction";
