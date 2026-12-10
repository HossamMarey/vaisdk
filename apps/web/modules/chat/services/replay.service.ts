import type { UIMessageChunk } from "ai";

import type { ChatMessageMetadata } from "@sahm/shared";
import type { ScriptedAnswer, ToolCallStep } from "@sahm/shared/demo";

import type { ReplayPacer } from "./replay-pacer.service";

/** Whole words, with long ones cut up, so text arrives about a token at a time. */
const TEXT_PIECE = /\s*\S{1,6}|\s+/gu;

function* toTextChunks(id: string, text: string): Generator<UIMessageChunk> {
  yield { type: "text-start", id };
  for (const delta of text.match(TEXT_PIECE) ?? []) {
    yield { type: "text-delta", id, delta };
  }
  yield { type: "text-end", id };
}

/** The call, then its result or error, then its Sources as source parts. */
function* toToolCallChunks(
  toolCallId: string,
  step: ToolCallStep,
): Generator<UIMessageChunk> {
  const { toolName, input } = step;

  yield { type: "tool-input-available", toolCallId, toolName, input };

  if ("error" in step) {
    yield { type: "tool-output-error", toolCallId, errorText: step.error };
    return;
  }
  yield { type: "tool-output-available", toolCallId, output: step.result };

  for (const [index, { url, title }] of step.result.sources.entries()) {
    const sourceId = `${toolCallId}-source-${index}`;

    yield { type: "source-url", sourceId, url, title };
  }
}

const SAMPLE_METADATA: ChatMessageMetadata = { isSampleAnswer: true };

/** The Scripted answer as the UI message stream a real Model would send. */
function* toChunks(
  answer: ScriptedAnswer,
  isSample: boolean,
): Generator<UIMessageChunk> {
  yield isSample
    ? { type: "start", messageMetadata: SAMPLE_METADATA }
    : { type: "start" };
  for (const [index, step] of answer.steps.entries()) {
    const id = `${answer.id}-${index}`;

    if (step.type === "text") {
      yield* toTextChunks(id, step.text);
    } else {
      yield* toToolCallChunks(id, step);
    }
  }
  yield { type: "finish" };
}

interface ReplayOptions {
  /** Says beside the text that this answer is only a sample. */
  isSample: boolean;
  pace: ReplayPacer;
  /** Ends the replay when it aborts. */
  signal: AbortSignal;
}

/**
 * Streams a Scripted answer one chunk at a time. It ends early when `signal`
 * aborts or the reader cancels, so nothing runs for an answer nobody sees.
 */
export const replayScriptedAnswer = (
  answer: ScriptedAnswer,
  { isSample, pace, signal }: ReplayOptions,
): ReadableStream<UIMessageChunk> => {
  const chunks = toChunks(answer, isSample);
  const cancellation = new AbortController();
  const stopSignal = AbortSignal.any([signal, cancellation.signal]);

  return new ReadableStream({
    async pull(controller) {
      const next = chunks.next();

      if (!next.done) {
        await pace(next.value, stopSignal);
      }
      // A cancelled stream is already closed.
      if (cancellation.signal.aborted) {
        return;
      }
      if (next.done || signal.aborted) {
        controller.close();
        return;
      }
      controller.enqueue(next.value);
    },
    cancel() {
      cancellation.abort();
    },
  });
};
