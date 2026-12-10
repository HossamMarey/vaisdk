import { chatRequestSchema, MAX_CHAT_REQUEST_BYTES } from "@sahm/shared";
import type { ChatRequest, ChatRequestError } from "@sahm/shared";

type ReadChatRequestResult =
  { chatRequest: ChatRequest } | { error: ChatRequestError };

/** Reads and checks the body of a request to the chat route. */
export const readChatRequest = async (
  request: Request,
): Promise<ReadChatRequestResult> => {
  const body = await request.text();

  if (new TextEncoder().encode(body).length > MAX_CHAT_REQUEST_BYTES) {
    return { error: "request_too_large" };
  }

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return { error: "invalid_json" };
  }

  const parsed = chatRequestSchema.safeParse(json);

  return parsed.success
    ? { chatRequest: parsed.data }
    : { error: "invalid_request" };
};
