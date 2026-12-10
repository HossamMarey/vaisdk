"use client";

import {
  type ProfilerOnRenderCallback,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import {
  type BlockRenderListener,
  clearParseCache,
} from "@sahm/markdown/react";

import { SAMPLE_TEXT, SAMPLE_TOKENS } from "../constants/sample-answer.const";
import { loadRenderers } from "../services/load-renderers.service";
import { createRenderTally } from "../services/render-tally.service";
import { streamByFrame } from "../services/stream-by-frame.service";
import type {
  BenchAnswerHandle,
  BenchMode,
  BenchResult,
} from "../types/bench.types";
import { countDroppedFrames } from "../utils/count-dropped-frames.util";

export type BenchRun = {
  /** Tells one run's Answer from the next one's. */
  id: number;
  mode: BenchMode;
  onBlockRender: BlockRenderListener;
  onCommit: ProfilerOnRenderCallback;
};

export interface UseBenchRunResult {
  /** The latest run, whose Answer is on screen. */
  run: BenchRun | undefined;
  /** Unset when nothing is running. */
  runningMode: BenchMode | undefined;
  /** What the last finished run of each way measured. */
  results: Partial<Record<BenchMode, BenchResult>>;
  answerRef: RefObject<BenchAnswerHandle | null>;
  start: (mode: BenchMode) => void;
  stop: () => void;
}

const nextFrame = () =>
  new Promise<number>((resolve) => requestAnimationFrame(resolve));

/** Streams the long Answer one way or the other, and measures it. */
export const useBenchRun = (): UseBenchRunResult => {
  const [run, setRun] = useState<BenchRun>();
  const [runningMode, setRunningMode] = useState<BenchMode>();
  const [results, setResults] = useState<UseBenchRunResult["results"]>({});
  const answerRef = useRef<BenchAnswerHandle>(null);
  const controllerRef = useRef<AbortController>(null);
  const runCountRef = useRef(0);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const measure = async (mode: BenchMode, signal: AbortSignal) => {
    const tally = createRenderTally();
    const commits = { count: 0, totalMs: 0 };

    runCountRef.current += 1;
    // An empty Answer replaces the last run's before anything is measured.
    flushSync(() =>
      setRun({
        id: runCountRef.current,
        mode,
        onBlockRender: tally.record,
        onCommit: (_id, _phase, actualDuration) => {
          commits.count += 1;
          commits.totalMs += actualDuration;
        },
      }),
    );
    await loadRenderers(SAMPLE_TEXT);
    // Otherwise a second run would find every Final block already parsed.
    clearParseCache();
    await nextFrame();
    commits.count = 0;
    commits.totalMs = 0;

    const frameTimes = await streamByFrame({
      tokens: SAMPLE_TOKENS,
      show: (text, isStreaming) => answerRef.current?.show(text, isStreaming),
      nextFrame,
      signal,
    });

    if (!frameTimes) {
      return;
    }
    const result: BenchResult = {
      blocks: tally.read(),
      // An ordinary production build never calls `onRender`.
      averageCommitMs:
        commits.count > 0 ? commits.totalMs / commits.count : undefined,
      droppedFrames: countDroppedFrames(frameTimes),
      durationMs: (frameTimes.at(-1) ?? 0) - (frameTimes[0] ?? 0),
    };

    setResults((earlier) => ({ ...earlier, [mode]: result }));
    setRunningMode(undefined);
  };

  const stop = () => {
    controllerRef.current?.abort();
    setRunningMode(undefined);
  };

  const start = (mode: BenchMode) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setRunningMode(mode);
    void measure(mode, controller.signal);
  };

  return { run, runningMode, results, answerRef, start, stop };
};
