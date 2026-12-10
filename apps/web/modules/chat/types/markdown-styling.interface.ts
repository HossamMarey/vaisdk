/** A stretch of a draft, as places in its text. */
export interface TextRange {
  from: number;
  to: number;
}

/** What a stretch of text is drawn as. */
export type SpanStyle =
  | "strong"
  | "emphasis"
  | "strikethrough"
  | "inlineCode"
  | "linkText"
  /** The address of a link. */
  | "url"
  /** `#`, then `##`, then every deeper heading. */
  | "heading1"
  | "heading2"
  | "heading3"
  | "listNumber"
  /** All of a code block. */
  | "codeBlock";

export interface MarkdownSpan extends TextRange {
  style: SpanStyle;
}

/** Markdown's own characters, which show only while the cursor is by them. */
export interface MarkdownMarker extends TextRange {
  /** A cursor or a selection touching this shows them. */
  scope: TextRange;
  /** Drawn as a bullet while hidden, where other markers are left out. */
  isBullet?: boolean;
}

/** A whole line that is part of a quote or of a code block. */
export interface MarkdownLine {
  /** Which line of the draft, counted from 0. */
  index: number;
  kind: "quote" | "code";
  /** The first line of its quote or code block, and its last. */
  isFirst: boolean;
  isLast: boolean;
}

/** How the Markdown in a draft is drawn. The draft itself stays as typed. */
export interface MarkdownStyling {
  spans: MarkdownSpan[];
  markers: MarkdownMarker[];
  lines: MarkdownLine[];
}
