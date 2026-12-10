/** Why the chat route turned a request down. It never repeats the request. */
export type ChatRequestError =
  | "invalid_json"
  | "invalid_request"
  | "request_too_large"
  | "live_mode_unavailable";

/** The body of a turned-down request. */
export interface ChatRequestErrorResponse {
  error: ChatRequestError;
}
