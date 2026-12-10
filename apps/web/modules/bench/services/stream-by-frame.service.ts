import { TOKENS_PER_FRAME } from "../constants/bench.const";

export interface StreamByFrameOptions {
  tokens: readonly string[];
  /** Draws the text so far. It must be on screen when this returns. */
  show: (text: string, isStreaming: boolean) => void;
  /** Resolves when the next frame starts, with its time in milliseconds. */
  nextFrame: () => Promise<number>;
  signal: AbortSignal;
}

/**
 * Streams the tokens a few to a frame, drawing after each one, so slow drawing
 * holds frames back. Gives the time each frame started, or nothing when
 * `signal` stopped it.
 */
export const streamByFrame = async ({
  tokens,
  show,
  nextFrame,
  signal,
}: StreamByFrameOptions): Promise<number[] | undefined> => {
  const frameTimes = [await nextFrame()];
  let text = "";

  for (const [index, token] of tokens.entries()) {
    if (signal.aborted) {
      return undefined;
    }
    text += token;
    show(text, true);

    const isLastOfFrame =
      (index + 1) % TOKENS_PER_FRAME === 0 || index === tokens.length - 1;

    if (isLastOfFrame) {
      frameTimes.push(await nextFrame());
    }
  }
  if (signal.aborted) {
    return undefined;
  }
  show(text, false);
  frameTimes.push(await nextFrame());

  return frameTimes;
};
