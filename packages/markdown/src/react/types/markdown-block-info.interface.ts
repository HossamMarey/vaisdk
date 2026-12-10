/** What a component inside a Block can know about it. */
export interface MarkdownBlockInfo {
  /**
   * The Block's Markdown as written. A node's `position.offset` counts into the
   * Markdown that was drawn, which starts the same way.
   */
  source: string;
  /** While true, this is the Live block: it can still grow. */
  isLive: boolean;
}
