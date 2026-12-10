/** The same stream, calling `onCancel` when its reader gives up on it. */
export const onStreamCancel = <T>(
  stream: ReadableStream<T>,
  onCancel: () => void,
): ReadableStream<T> => {
  const reader = stream.getReader();
  let isCancelled = false;

  return new ReadableStream<T>({
    async pull(controller) {
      const { done, value } = await reader.read();

      // A cancelled stream is already closed.
      if (isCancelled) {
        return;
      }
      if (done) {
        controller.close();
        return;
      }
      controller.enqueue(value);
    },
    cancel(reason) {
      isCancelled = true;
      onCancel();
      return reader.cancel(reason);
    },
  });
};
