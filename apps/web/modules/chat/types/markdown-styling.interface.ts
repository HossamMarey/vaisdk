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
  | "url";

export interface MarkdownSpan extends TextRange {
  style: SpanStyle;
}

/** Markdown's own characters, which show only while the cursor is by them. */
export interface MarkdownMarker extends TextRange {
  /** A cursor or a selection touching this shows them. */
  scope: TextRange;
}

/** How the Markdown in a draft is drawn. The draft itself stays as typed. */
export interface MarkdownStyling {
  spans: MarkdownSpan[];
  markers: MarkdownMarker[];
}
