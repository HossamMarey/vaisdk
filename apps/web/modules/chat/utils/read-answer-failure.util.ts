import { errorResponseSchema } from "@sahm/shared";
import type { ErrorResponse } from "@sahm/shared";

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/**
 * Why an Answer failed, from `useChat`'s error. Its message holds what our
 * server sent: a stream's `errorText`, or the body of a refused request.
 */
export const readAnswerFailure = (error: Error | undefined): ErrorResponse => {
  // How `fetch` says the request didn't get through, or the stream broke off.
  if (error?.name === "TypeError") {
    return { error: "network" };
  }
  const sent = parseJson(error?.message ?? "");
  const failure = errorResponseSchema.safeParse(sent).data;

  if (failure) {
    return failure;
  }
  // Our own size limit, which only a long Conversation reaches.
  const isTooLarge =
    typeof sent === "object" &&
    sent !== null &&
    "error" in sent &&
    sent.error === "request_too_large";

  return { error: isTooLarge ? "context_too_long" : "unknown" };
};
