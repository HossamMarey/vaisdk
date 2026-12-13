"use client";

import { useTranslations } from "next-intl";
import { WrapText } from "lucide-react";
import { Fragment, useState } from "react";

import { CopyButton } from "@/common/components/features/copy-button";
import { Button } from "@/common/components/ui/button";
import {
  CodeBlock as CodeBlockFrame,
  CodeBlockActions,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/common/components/ui/code-block";
import { useLocale } from "@/common/hooks/use-locale";
import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";
import type { HighlightedLine } from "@/lib/shiki.lib";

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
  const t = useTranslations("codeBlock");
  const [isWrapped, setIsWrapped] = useState(false);

  const handleToggleWrap = () => {
    setIsWrapped((isCurrentlyWrapped) => !isCurrentlyWrapped);
  };

  const labelClass =
    "font-label text-label leading-label rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar";

  return (
    <CodeBlockFrame className="max-w-full rounded-md border-border bg-code-bg text-on-code dark:bg-code-bg">
      <CodeBlockHeader
        // The header isn't part of the Message's words.
        data-find-skip=""
        dir={LOCALE_DIRECTIONS[locale]}
        lang={locale}
        className="justify-between gap-sm border-b border-border bg-surface-muted px-md py-xs"
      >
        {language ? (
          <CodeBlockTitle
            dir="ltr"
            lang="en"
            className="font-code text-label leading-label font-normal text-on-surface-muted"
          >
            {language}
          </CodeBlockTitle>
        ) : (
          <CodeBlockTitle
            className={cn("font-normal text-on-surface-muted", labelClass)}
          >
            {t("plainTextLabel")}
          </CodeBlockTitle>
        )}

        <CodeBlockActions className="my-0 me-0 gap-xs">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={isWrapped}
            aria-label={t("wrapLinesAriaLabel")}
            onClick={handleToggleWrap}
            className={cn(
              "rounded-md transition-colors duration-micro motion-reduce:transition-none",
              isWrapped
                ? "bg-accent text-on-accent hover:bg-accent hover:text-on-accent"
                : "text-on-surface-muted hover:bg-surface hover:text-on-surface",
            )}
          >
            <WrapText className="size-md shrink-0" aria-hidden="true" />
            <span className={labelClass}>{t("wrapLabel")}</span>
          </Button>

          <CopyButton
            text={code}
            copyLabel={t("copyCodeAriaLabel")}
            copiedLabel={t("copiedCodeAriaLabel")}
            caption={{ copy: t("copyLabel"), copied: t("copiedLabel") }}
          />
        </CodeBlockActions>
      </CodeBlockHeader>

      <pre
        dir="ltr"
        lang="en"
        tabIndex={0}
        aria-label={t("codeRegionAriaLabel")}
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
                      <span key={tokenIndex} style={{ color: token.color }}>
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
    </CodeBlockFrame>
  );
};
