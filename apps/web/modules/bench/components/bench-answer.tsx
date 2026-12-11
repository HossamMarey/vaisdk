"use client";

import {
  Profiler,
  type ProfilerOnRenderCallback,
  type Ref,
  useImperativeHandle,
  useState,
} from "react";
import { flushSync } from "react-dom";

import {
  type BlockRenderListener,
  Markdown,
  NaiveMarkdown,
} from "@sahm/markdown/react";

import {
  MARKDOWN_BLOCK_CLASS,
  MARKDOWN_COMPONENTS,
} from "@/common/components/features/markdown/markdown-components";

import type { BenchAnswerHandle, BenchMode } from "../types/bench.types";

interface BenchAnswerProps {
  ref: Ref<BenchAnswerHandle>;
  mode: BenchMode;
  label: string;
  onBlockRender: BlockRenderListener;
  onCommit: ProfilerOnRenderCallback;
}

/**
 * The Answer being streamed, in a box that stays at its end. It holds the text
 * itself, so that a new token renders nothing else on the page.
 */
export const BenchAnswer = ({
  ref,
  mode,
  label,
  onBlockRender,
  onCommit,
}: BenchAnswerProps) => {
  const [answer, setAnswer] = useState({ text: "", isStreaming: true });

  useImperativeHandle(
    ref,
    () => ({
      show: (text, isStreaming) =>
        flushSync(() => setAnswer({ text, isStreaming })),
    }),
    [],
  );

  const Renderer = mode === "naive" ? NaiveMarkdown : Markdown;

  return (
    // Reversed, so it keeps showing the end as the text grows, with no script.
    <div
      tabIndex={0}
      role="region"
      aria-label={label}
      className="flex h-96 flex-col-reverse overflow-y-auto scrollbar-gutter-stable rounded-md border border-border bg-surface px-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <article
        dir="auto"
        lang="en"
        className="mb-auto w-full min-w-0 shrink-0 space-y-md py-lg text-start font-body-md text-body-md leading-body-md tracking-body-md wrap-break-word text-on-surface"
      >
        <Profiler id="bench-answer" onRender={onCommit}>
          <Renderer
            text={answer.text}
            isStreaming={answer.isStreaming}
            blockClassName={MARKDOWN_BLOCK_CLASS}
            components={MARKDOWN_COMPONENTS}
            onBlockRender={onBlockRender}
          />
        </Profiler>
      </article>
    </div>
  );
};
