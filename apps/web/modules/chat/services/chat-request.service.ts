import { chatRequestSchema, MAX_CHAT_REQUEST_BYTES } from "@sahm/shared";
import type { ChatRequest, ChatRequestError } from "@sahm/shared";

type ReadChatRequestResult =
  { chatRequest: ChatRequest } | { error: ChatRequestError };

/**
 * The body as text, or `null` as soon as it passes `limit` bytes. Counts what
 * actually arrives, since Content-Length can be missing or wrong, and reads no
 * further than the limit.
 */
const readTextUpTo = async (
  request: Request,
  limit: number,
): Promise<string | null> => {
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;

  while (reader) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  return text + decoder.decode();
};

/** Reads and checks the body of a request to the chat route. */
export const readChatRequest = async (
  request: Request,
): Promise<ReadChatRequestResult> => {
  const body = await readTextUpTo(request, MAX_CHAT_REQUEST_BYTES);

  if (body === null) {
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
