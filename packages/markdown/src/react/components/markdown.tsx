import { useMemo } from "react";

import { splitBlocks } from "../../utils/split-blocks.util";
import type { BlockRenderListener } from "../types/block-render-listener.types";
import type { MarkdownComponents } from "../types/markdown-components.types";
import { MarkdownBlock } from "./markdown-block";

interface MarkdownProps {
  /** One stretch of Markdown, such as one text part of an Answer. */
  text: string;
  /** While true, the text can still grow, so its last Block is the Live block. */
  isStreaming?: boolean;
  /**
   * Draws each line break as written, as the person's own Message wants.
   * Markdown otherwise shows a single one as a space.
   */
  shouldKeepLineBreaks?: boolean;
  /**
   * What draws each element. Pass the same object every time: a new one renders
   * every Block again.
   */
  components?: MarkdownComponents | undefined;
  /** For measuring. Like `components`, pass the same function every time. */
  onBlockRender?: BlockRenderListener | undefined;
}

/** Markdown as formatted Blocks, each rendered again only when it changes. */
export const Markdown = ({
  text,
  isStreaming = false,
  shouldKeepLineBreaks = false,
  components,
  onBlockRender,
}: MarkdownProps) => {
  const blocks = useMemo(() => splitBlocks(text), [text]);

  return blocks.map(({ key, source }) => (
    <MarkdownBlock
      key={key}
      blockKey={key}
      // Blank lines after a Block change nothing in it, so they don't count.
      source={source.trimEnd()}
      isLive={isStreaming && key === blocks.length - 1}
      shouldKeepLineBreaks={shouldKeepLineBreaks}
      components={components}
      onBlockRender={onBlockRender}
    />
  ));
};
