/** Why the chat route turned a request down. It never repeats the request. */
export type ChatRequestError =
  | "invalid_json"
  | "invalid_request"
  | "request_too_large"
  | "unknown_provider"
  /** Not one of that Provider's Models, whether or not another has it. */
  | "unknown_model"
  /** Live mode with no API key. */
  | "invalid_key";

/** The body of a turned-down request. */
export interface ChatRequestErrorResponse {
  error: ChatRequestError;
}
