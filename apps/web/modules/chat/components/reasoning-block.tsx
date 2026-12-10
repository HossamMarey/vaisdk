"use client";

import { Brain, ChevronDown, Loader2 } from "lucide-react";
import { useId } from "react";

import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import { useOpenDetail } from "../hooks/use-open-detail";
import { getTextLang } from "../utils/get-text-lang.util";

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
  const contentId = useId();

  return (
    <div
      lang={locale}
      dir={LOCALE_DIRECTIONS[locale]}
      aria-busy={isThinking || undefined}
      className="rounded-md border border-border bg-surface-muted text-start font-body-sm text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? contentId : undefined}
        onClick={toggle}
        className="flex w-full cursor-pointer items-center gap-sm rounded-md px-md py-sm font-label text-label leading-label font-medium text-on-surface transition-colors duration-150 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none motion-reduce:transition-none rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
      >
        {isThinking ? (
          <Loader2
            aria-hidden="true"
            className="size-4 shrink-0 animate-spin text-primary motion-reduce:animate-none"
          />
        ) : (
          <Brain
            aria-hidden="true"
            className="size-4 shrink-0 text-on-surface-muted"
          />
        )}
        <span>{label}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "ms-auto size-4 shrink-0 text-on-surface-muted transition-transform duration-150 motion-reduce:transition-none",
            isOpen && "rotate-180",
          )}
        />
      </button>
      {isOpen ? (
        // The Reasoning has its own language, which may not be the UI locale's.
        <p
          id={contentId}
          dir="auto"
          lang={getTextLang(text)}
          className="whitespace-pre-wrap border-t border-border px-md py-sm text-start"
        >
          {text.trim()}
        </p>
      ) : null}
    </div>
  );
};
