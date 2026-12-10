"use client";

import type { ReactNode } from "react";

import { MARKDOWN_COPY } from "@sahm/i18n";
import {
  useMarkdownBlock,
  type MarkdownElementProps,
} from "@sahm/markdown/react";

import { CopyButton } from "@/common/components/features/copy-button";
import { useLocale } from "@/common/hooks/use-locale";
import { extractTableMarkdown } from "@/common/utils/extract-table-markdown.util";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";

interface DataTableProps extends MarkdownElementProps {
  children?: ReactNode;
}

/**
 * A table in an Answer: styled to Sahm's hairline surface grammar, scrolls
 * inside its own keyboard-focusable box when wide, and offers a Markdown copy
 * button once its Block is final.
 */
export const DataTable = ({ children, node }: DataTableProps) => {
  const { source, isLive } = useMarkdownBlock();
  const locale = useLocale();
  const copy = MARKDOWN_COPY[locale];
  const markdown = isLive ? "" : extractTableMarkdown(source, node);

  return (
    <div className="my-sm w-full max-w-full min-w-0 overflow-hidden rounded-md border border-border bg-surface-elevated">
      <div
        dir={LOCALE_DIRECTIONS[locale]}
        lang={locale}
        className="flex h-10 items-center justify-end border-b border-border bg-surface-muted/60 px-xs"
      >
        {markdown ? (
          <CopyButton
            text={markdown}
            copyLabel={copy.copyTableLabel}
            copiedLabel={copy.copiedLabel}
          />
        ) : null}
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label={copy.tableRegionLabel}
        className="w-full overflow-x-auto focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-inset"
      >
        <table className="w-full border-collapse font-body-sm text-body-sm leading-body-sm text-on-surface tabular-nums rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar [&_tbody_tr]:transition-colors [&_tbody_tr]:hover:bg-surface-muted/40 motion-reduce:[&_tbody_tr]:transition-none [&_tbody_tr:last-child_td]:border-b-0">
          {children}
        </table>
      </div>
    </div>
  );
};
