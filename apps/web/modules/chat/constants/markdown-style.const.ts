import type { SpanStyle } from "../types/markdown-styling.interface";

/** How the composer draws each kind of Markdown (`DESIGN.md`, Composer). */
export const SPAN_CLASSES: Record<SpanStyle, string> = {
  strong: "font-semibold",
  // Arabic has no italic.
  emphasis: "italic rtl:font-semibold rtl:not-italic",
  strikethrough: "line-through",
  inlineCode: "rounded-sm bg-code-bg font-code text-code text-on-code",
  linkText: "text-primary underline underline-offset-2",
  url: "",
};

/** What is always read left to right, whatever the line around it does. */
export const LTR_STYLES: ReadonlySet<SpanStyle> = new Set([
  "inlineCode",
  "url",
]);

/** A marker that shows, because the cursor is by it. */
export const SHOWN_MARKER_CLASS = "text-on-surface-muted";

export const HIDDEN_MARKER_CLASS = "hidden";
