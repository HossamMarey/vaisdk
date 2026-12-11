"use client";

import { Brain, Loader2 } from "lucide-react";

import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/common/components/ui/trace";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import { useOpenDetail } from "../hooks/use-open-detail";
import { DirectedLines } from "./directed-lines";

interface ReasoningBlockProps {
  /** Names this block among all those in the Conversation. */
  id: string;
  /** The Reasoning that has arrived. */
  text: string;
  locale: Locale;
  /** Names the block, in the UI locale. */
  label: string;
  /** While true, the Model is still thinking: nothing has followed this yet. */
  isThinking: boolean;
}

/** An Answer's Reasoning, folded until the person opens it. */
export const ReasoningBlock = ({
  id,
  text,
  locale,
  label,
  isThinking,
}: ReasoningBlockProps) => {
  const { isOpen, toggle } = useOpenDetail(id);

  return (
    <Trace
      lang={locale}
      dir={LOCALE_DIRECTIONS[locale]}
      aria-busy={isThinking || undefined}
      className="gap-0"
    >
      <TraceCollapsible
        open={isOpen}
        onOpenChange={() => toggle()}
        className="rounded-md border border-border bg-surface-muted text-start font-body-sm text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
      >
        <TraceCollapsibleTrigger className="w-full justify-between gap-sm rounded-md px-md py-sm font-label text-label leading-label font-medium text-on-surface hover:bg-accent/50 hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface pointer-coarse:min-h-touch-target rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
          <TraceLine
            {...(isThinking ? { status: "running" as const } : {})}
            className="min-w-0 flex-1 gap-sm text-on-surface"
          >
            <TraceIcon
              className={isThinking ? "text-primary" : "text-on-surface-muted"}
            >
              {isThinking ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" />
              ) : (
                <Brain />
              )}
            </TraceIcon>
            <TraceTitle>{label}</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="m-0 border-s-0 border-t border-border px-md py-sm text-on-surface-muted">
          {/* The Reasoning has its own language, which may not be the UI locale's. */}
          <p className="whitespace-pre-wrap">
            <DirectedLines
              text={text.trim()}
              inheritedDir={LOCALE_DIRECTIONS[locale]}
              isLastFinal={!isThinking}
            />
          </p>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
};
