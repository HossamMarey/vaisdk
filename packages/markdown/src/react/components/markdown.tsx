import { useMemo } from "react";

import { splitBlocks } from "../../utils/split-blocks.util";
import type { MarkdownComponents } from "../types/markdown-components.types";
import { MarkdownBlock } from "./markdown-block";

interface MarkdownProps {
  /** One stretch of Markdown, such as one text part of an Answer. */
  text: string;
  components?: MarkdownComponents | undefined;
}

/** Markdown as formatted Blocks. */
export const Markdown = ({ text, components }: MarkdownProps) => {
  const blocks = useMemo(() => splitBlocks(text), [text]);

  return blocks.map(({ key, source }) => (
    // Blank lines after a Block change nothing in it, so they don't count.
    <MarkdownBlock
      key={key}
      source={source.trimEnd()}
      components={components}
    />
  ));
};
