import type { UIMessageChunk } from "ai";

/**
 * Called before each chunk of a replay; the chunk is sent once it resolves.
 * It must resolve as soon as `signal` aborts, and leave no timer behind.
 */
export type ReplayPacer = (
  next: UIMessageChunk,
  signal: AbortSignal,
) => Promise<void>;

/** The pause before text or a Tool call starts, like a Model thinking. */
const START_MS = 400;
/** How long a Tool call stays pending, so the person sees it. */
const TOOL_CALL_MS = 1500;
/** Each piece of text takes between these, so the speed is a little uneven. */
const MIN_PIECE_MS = 15;
const MAX_PIECE_MS = 45;

const getDelay = (next: UIMessageChunk): number => {
  switch (next.type) {
    case "text-start":
    case "tool-input-available":
      return START_MS;
    case "text-delta":
      return MIN_PIECE_MS + Math.random() * (MAX_PIECE_MS - MIN_PIECE_MS);
    case "tool-output-available":
    case "tool-output-error":
      return TOOL_CALL_MS;
    default:
      return 0;
  }
};

const sleep = (milliseconds: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, milliseconds);
    signal.addEventListener("abort", finish);
  });

/** The speed a person sees: a realistic, slightly irregular stream. */
export const paceRealistically: ReplayPacer = async (next, signal) => {
  const delay = getDelay(next);

  if (delay > 0) {
    await sleep(delay, signal);
  }
};
