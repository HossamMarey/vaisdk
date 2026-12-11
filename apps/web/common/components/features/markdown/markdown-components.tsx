import { createElement, type ComponentType, type HTMLAttributes } from "react";

import type {
  MarkdownComponents,
  MarkdownElementProps,
} from "@sahm/markdown/react";

import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/common/components/ui/table";
import { cn } from "@/common/utils/cn.util";

import { CodeBlock } from "./code-block";
import { DataTable } from "./data-table";
import { InlineCode } from "./inline-code";
import { MarkdownLink } from "./markdown-link";

type StyledProps = HTMLAttributes<HTMLElement> & MarkdownElementProps;

/** A plain HTML element or shadcn component with Sahm's classes on it. */
const styled = (
  tag: string | ComponentType<HTMLAttributes<HTMLElement>>,
  classes?: string,
) =>
  function Styled({ className, node, ...props }: StyledProps) {
    // The HTML tree node isn't an attribute.
    void node;
    return createElement(tag, {
      ...props,
      className: cn(classes, className),
    });
  };

const HEADING_SM =
  "font-display text-heading-sm leading-heading-sm font-semibold tracking-heading-sm rtl:font-display-ar rtl:text-heading-sm-ar rtl:leading-heading-sm-ar rtl:tracking-heading-sm-ar";
const CELL =
  "h-auto border-b border-e border-border px-md py-sm text-start align-top whitespace-normal last:border-e-0";
const LIST = "space-y-xs ps-xl";

/**
 * What draws an Answer's Markdown. It's one object for every Answer, so that a
 * Final block never renders again. Logical classes only: the direction is the
 * Message's.
 */
export const MARKDOWN_COMPONENTS: MarkdownComponents = {
  h2: styled(
    "h2",
    "font-display text-heading-lg leading-heading-lg font-semibold tracking-heading-lg rtl:font-display-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar",
  ),
  h3: styled(
    "h3",
    "font-display text-heading-md leading-heading-md font-semibold tracking-heading-md rtl:font-display-ar rtl:text-heading-md-ar rtl:leading-heading-md-ar rtl:tracking-heading-md-ar",
  ),
  h4: styled("h4", HEADING_SM),
  h5: styled("h5", HEADING_SM),
  h6: styled("h6", HEADING_SM),
  // Raw HTML shows as written, line breaks and all.
  p: styled("p", "data-raw-html:whitespace-pre-wrap"),
  strong: styled("strong", "font-semibold"),
  // Arabic has no italic.
  em: styled("em", "italic rtl:font-semibold rtl:not-italic"),
  ul: styled("ul", cn(LIST, "list-disc [&.contains-task-list]:list-none")),
  ol: styled("ol", cn(LIST, "list-decimal")),
  li: styled("li", "space-y-xs"),
  input: styled("input", "me-sm align-middle accent-primary"),
  blockquote: styled(
    "blockquote",
    "space-y-sm border-s-4 border-border ps-lg text-on-surface-muted",
  ),
  hr: styled("hr", "border-border"),
  thead: styled(TableHeader, "[&_tr]:border-b-0 [&_tr]:hover:bg-transparent"),
  tbody: styled(TableBody),
  tr: styled(TableRow, "border-b-0 hover:bg-surface-muted/40"),
  th: styled(
    TableHead,
    cn(CELL, "bg-surface-muted/50 font-semibold align-bottom"),
  ),
  td: styled(TableCell, CELL),
  table: DataTable,
  a: MarkdownLink,
  code: InlineCode,
  pre: CodeBlock,
};
