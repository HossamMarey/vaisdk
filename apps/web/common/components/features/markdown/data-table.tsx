"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import {
  useMarkdownBlock,
  type MarkdownElementProps,
} from "@sahm/markdown/react";

import { CopyButton } from "@/common/components/features/copy-button";
import { Table } from "@/common/components/ui/table";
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
  const t = useTranslations("markdown");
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
            copyLabel={t("copyTableLabel")}
            copiedLabel={t("copiedLabel")}
          />
        ) : null}
      </div>
      <Table
        containerProps={{
          tabIndex: 0,
          role: "region",
          "aria-label": t("tableRegionLabel"),
          className:
            "focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-inset",
        }}
        className="border-collapse font-body-sm text-body-sm leading-body-sm text-on-surface tabular-nums rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar [&_tbody_tr:last-child_td]:border-b-0"
      >
        {children}
      </Table>
    </div>
  );
};
