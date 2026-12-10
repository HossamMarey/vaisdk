import type { FinishReason, UIMessageChunk } from "ai";

import type { ProviderErrorCode } from "@sahm/shared";

/** Ways a stream can end as if all were well, when the Answer isn't. */
const FAILED_ENDINGS: Partial<Record<FinishReason, ProviderErrorCode>> = {
  // A safety filter stopped it.
  "content-filter": "content_filtered",
  // The Provider's stream closed before saying the Answer was complete.
  interrupted: "provider_unavailable",
};

/**
 * The stream with every unfinished Answer ending in an error chunk: one of the
 * endings above, or the connection to the Provider breaking, which would
 * otherwise break the browser's stream and look like it had gone offline.
 */
export const failUnfinishedAnswer = (
  stream: ReadableStream<UIMessageChunk>,
  toErrorText: (code: ProviderErrorCode) => string,
): ReadableStream<UIMessageChunk> => {
  const reader = stream.getReader();
  let hasFailed = false;
  const toErrorChunk = (code: ProviderErrorCode): UIMessageChunk => ({
    type: "error",
    errorText: toErrorText(code),
  });

  return new ReadableStream<UIMessageChunk>({
    async pull(controller) {
      let next: ReadableStreamReadResult<UIMessageChunk>;

      try {
        next = await reader.read();
      } catch {
        controller.enqueue(toErrorChunk("provider_unavailable"));
        controller.close();
        return;
      }
      if (next.done) {
        controller.close();
        return;
      }
      const chunk = next.value;
      const code =
        chunk.type === "finish" && chunk.finishReason
          ? FAILED_ENDINGS[chunk.finishReason]
          : undefined;

      if (code && !hasFailed) {
        controller.enqueue(toErrorChunk(code));
        return;
      }
      hasFailed ||= chunk.type === "error";
      controller.enqueue(chunk);
    },
    cancel: (reason) => reader.cancel(reason),
  });
};
