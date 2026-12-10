"use client";

import { Fragment } from "react";

import { CODE_BLOCK_COPY } from "@sahm/i18n";

import { useLocale } from "@/common/hooks/use-locale";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";
import type { HighlightedLine } from "@/lib/shiki.lib";

export interface CodeBlockViewProps {
  code: string;
  language?: string | undefined;
  /** Shiki token lines when ready; renders plain monospaced text when omitted. */
  highlightedLines?: readonly HighlightedLine[] | undefined;
}

/**
 * Reusable code block view: header bar + LTR-island `<pre>` body. Used for
 * ordinary code blocks and as the plain fallback for diagrams and charts.
 */
export const CodeBlockView = ({
  code,
  language,
  highlightedLines,
}: CodeBlockViewProps) => {
  const locale = useLocale();
  const copy = CODE_BLOCK_COPY[locale];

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
          <span className="truncate font-label text-label leading-label text-on-surface-muted rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
            {copy.plainTextLabel}
          </span>
        )}
      </div>

      <pre
        dir="ltr"
        lang="en"
        tabIndex={0}
        aria-label={copy.codeRegionAriaLabel}
        className="overflow-x-auto whitespace-pre p-lg text-start font-code text-code leading-code text-on-code focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
