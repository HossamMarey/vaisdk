/** The two ways the bench page draws the Answer. */
export type BenchMode = "memoized" | "naive";

/** How often one Block rendered during a run. */
export type BlockRenders = {
  /** The Block's place in the Answer, from 0. */
  key: number;
  /** Renders while it was the Live block. */
  live: number;
  /** Renders that made it final. */
  finishing: number;
  /** Renders of it after it was already final, such as when it's split again. */
  extra: number;
};

export type BenchResult = {
  blocks: readonly BlockRenders[];
  /** Unset when this build of React doesn't time its commits. */
  averageCommitMs: number | undefined;
  droppedFrames: number;
  durationMs: number;
};

export type BenchAnswerHandle = {
  /** Draws the text so far, on screen by the time it returns. */
  show: (text: string, isStreaming: boolean) => void;
};
