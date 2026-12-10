/**
 * The streaming Markdown engine's React renderer, imported as
 * `@sahm/markdown/react`. What draws each element is passed in (ADR 0005).
 */
export { Markdown } from "./components/markdown";
export { useMarkdownBlock } from "./hooks/use-markdown-block";
export type { MarkdownBlockInfo } from "./types/markdown-block-info.interface";
export type {
  CitationElementProps,
  MarkdownComponents,
  MarkdownElementProps,
} from "./types/markdown-components.types";
export { findFirstProseLetter } from "./utils/find-first-prose-letter.util";
