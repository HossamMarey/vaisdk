import type { UIMessageChunk } from "ai";

/**
 * The stream without the chunks only one Provider sends, such as Anthropic's
 * notes on the call. The chat shows none of them, and would take one for the
 * start of the Answer.
 */
export const dropCustomChunks = (
  stream: ReadableStream<UIMessageChunk>,
): ReadableStream<UIMessageChunk> =>
  stream.pipeThrough(
    new TransformStream<UIMessageChunk, UIMessageChunk>({
      transform(chunk, controller) {
        if (chunk.type !== "custom") {
          controller.enqueue(chunk);
        }
      },
    }),
  );
