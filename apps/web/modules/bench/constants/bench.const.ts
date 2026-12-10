/** One frame at 60 a second, in milliseconds. */
export const FRAME_MS = 1000 / 60;

/**
 * How much text arrives between two frames. Each token is still rendered on its
 * own. At 60 frames a second that's 240 tokens a second, far faster than a
 * Model writes.
 */
export const TOKENS_PER_FRAME = 4;
