/** One top-level piece of a stretch of Markdown text. */
export interface Block {
  /** Its place in the text. It stays the same as the text grows. */
  key: number;
  /** Its Markdown, with any blank lines after it. */
  source: string;
}
