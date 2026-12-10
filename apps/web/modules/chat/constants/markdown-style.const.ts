import type { SpanStyle } from "../types/markdown-styling.interface";

/** How the composer draws each kind of Markdown (`DESIGN.md`, Composer). */
export const SPAN_CLASSES: Record<SpanStyle, string> = {
  strong: "font-semibold",
};

/** A marker that shows, because the cursor is by it. */
export const SHOWN_MARKER_CLASS = "text-on-surface-muted";

export const HIDDEN_MARKER_CLASS = "hidden";
