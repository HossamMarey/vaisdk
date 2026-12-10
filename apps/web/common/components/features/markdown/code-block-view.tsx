"use client";

import { Check, Copy, WrapText } from "lucide-react";
import { Fragment, useEffect, useState } from "react";

import { CODE_BLOCK_COPY } from "@sahm/i18n";

import { Button } from "@/common/components/ui/button";
import { useLocale } from "@/common/hooks/use-locale";
import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";
import type { HighlightedLine } from "@/lib/shiki.lib";

const COPIED_NOTICE_MS = 2_000;

export interface CodeBlockViewProps {
  code: string;
  language?: string | undefined;
  /** Shiki token lines when ready; renders plain monospaced text when omitted. */
  highlightedLines?: readonly HighlightedLine[] | undefined;
}

/**
 * Reusable code block view: header bar (language, wrap toggle, copy) +
 * LTR-island `<pre>` body. Used for ordinary code blocks and as the plain
 * fallback for diagrams and charts.
 */
export const CodeBlockView = ({
  code,
  language,
  highlightedLines,
}: CodeBlockViewProps) => {
  const locale = useLocale();
  const copy = CODE_BLOCK_COPY[locale];
  const [isWrapped, setIsWrapped] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) {
      return;
    }
    const timer = setTimeout(() => setIsCopied(false), COPIED_NOTICE_MS);

    return () => clearTimeout(timer);
  }, [isCopied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setIsCopied(true);
    } catch {
      // The browser refused clipboard access, so don't claim it succeeded.
    }
  };

  const handleToggleWrap = () => {
    setIsWrapped((wrapped) => !wrapped);
  };

  const labelClass =
    "font-label text-label leading-label rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar";

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-md border border-border bg-code-bg">
      <div
        dir={LOCALE_DIRECTIONS[locale]}
        lang={locale}
        className="flex items-center justify-between gap-sm border-b border-border bg-surface-muted px-md py-xs"
      >
        {language ? (
          <span
            dir="ltr"
            lang="en"
            className="truncate font-code text-label leading-label text-on-surface-muted"
          >
            {language}
          </span>
        ) : (
          <span className={cn("truncate text-on-surface-muted", labelClass)}>
            {copy.plainTextLabel}
          </span>
        )}

        <div className="flex shrink-0 items-center gap-xs">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={isWrapped}
            aria-label={copy.wrapLinesAriaLabel}
            title={copy.wrapLinesAriaLabel}
            onClick={handleToggleWrap}
            className={cn(
              "rounded-md transition-colors duration-150 motion-reduce:transition-none",
              isWrapped
                ? "bg-accent text-on-accent hover:bg-accent hover:text-on-accent"
                : "text-on-surface-muted hover:bg-surface hover:text-on-surface",
            )}
          >
            <WrapText className="size-md shrink-0" aria-hidden="true" />
            <span className={labelClass}>{copy.wrapLabel}</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={
              isCopied ? copy.copiedCodeAriaLabel : copy.copyCodeAriaLabel
            }
            title={
              isCopied ? copy.copiedCodeAriaLabel : copy.copyCodeAriaLabel
            }
            onClick={() => void handleCopy()}
            className="rounded-md text-on-surface-muted transition-colors duration-150 hover:bg-surface hover:text-on-surface motion-reduce:transition-none"
          >
            {isCopied ? (
              <Check
                className="size-md shrink-0 text-success"
                aria-hidden="true"
              />
            ) : (
              <Copy className="size-md shrink-0" aria-hidden="true" />
            )}
            <span className={labelClass}>
              {isCopied ? copy.copiedLabel : copy.copyLabel}
            </span>
          </Button>
        </div>
      </div>

      <pre
        dir="ltr"
        lang="en"
        tabIndex={0}
        aria-label={copy.codeRegionAriaLabel}
        className={cn(
          "overflow-x-auto p-lg text-start font-code text-code leading-code text-on-code focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          isWrapped ? "whitespace-pre-wrap wrap-break-word" : "whitespace-pre",
        )}
      >
        <code>
          {highlightedLines
            ? highlightedLines.map((line, lineIndex) => (
                <Fragment key={lineIndex}>
                  {lineIndex > 0 ? "\n" : null}
                  {line.map((token, tokenIndex) =>
                    token.color ? (
                      <span
                        key={tokenIndex}
                        style={{ color: token.color }}
                      >
                        {token.content}
                      </span>
                    ) : (
                      <Fragment key={tokenIndex}>{token.content}</Fragment>
                    ),
                  )}
                </Fragment>
              ))
            : code}
        </code>
      </pre>
    </div>
  );
};
