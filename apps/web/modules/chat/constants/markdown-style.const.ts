import type {
  MarkdownLine,
  SpanStyle,
} from "../types/markdown-styling.interface";

// A heading looks as it will in an Answer.
const HEADING = "font-display font-semibold rtl:font-display-ar";

/** How the composer draws each kind of Markdown (`DESIGN.md`, Composer). */
export const SPAN_CLASSES: Record<SpanStyle, string> = {
  strong: "font-semibold",
  // Arabic has no italic.
  emphasis: "italic rtl:font-semibold rtl:not-italic",
  strikethrough: "line-through",
  inlineCode: "rounded-sm bg-code-bg font-code text-code text-on-code",
  linkText: "text-primary underline underline-offset-2",
  url: "",
  heading1: `${HEADING} text-heading-lg leading-heading-lg tracking-heading-lg rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar`,
  heading2: `${HEADING} text-heading-md leading-heading-md tracking-heading-md rtl:text-heading-md-ar rtl:leading-heading-md-ar rtl:tracking-heading-md-ar`,
  heading3: `${HEADING} text-heading-sm leading-heading-sm tracking-heading-sm rtl:text-heading-sm-ar rtl:leading-heading-sm-ar rtl:tracking-heading-sm-ar`,
  listNumber: "text-on-surface-muted",
  codeBlock: "font-code text-code leading-code text-on-code",
};

/** What is always read left to right, whatever the line around it does. */
export const LTR_STYLES: ReadonlySet<SpanStyle> = new Set([
  "inlineCode",
  "url",
]);

export const LINE_CLASSES: Record<MarkdownLine["kind"], string> = {
  quote: "border-s-4 border-border ps-lg text-on-surface-muted",
  code: "bg-code-bg px-md",
};

/** A code block's lines make one box, rounded at its two ends. */
export const CODE_FIRST_LINE_CLASS = "rounded-t-md";
export const CODE_LAST_LINE_CLASS = "rounded-b-md";

/** A marker that shows, because the cursor is by it. */
export const SHOWN_MARKER_CLASS = "text-on-surface-muted";

export const HIDDEN_MARKER_CLASS = "hidden";

/** A list's dash while the cursor is elsewhere (`globals.css`). */
export const BULLET_ATTRIBUTE = "data-markdown-bullet";
