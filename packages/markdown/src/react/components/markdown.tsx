import { useMemo } from "react";

import type { TextDir } from "@sahm/shared";

import { splitBlocks } from "../../utils/split-blocks.util";
import type { BlockRenderListener } from "../types/block-render-listener.types";
import type { MarkdownComponents } from "../types/markdown-components.types";
import { getBlockDirs } from "../utils/get-block-dirs.util";
import { toBlockProps } from "../utils/to-block-props.util";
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
   * The direction of what comes before this text: the first Block keeps it until
   * it has words of its own to go by. Left out, it's left to right.
   */
  inheritedDir?: TextDir;
  /**
   * Classes for each Block's element, such as the typography that has to follow
   * the Block's own `lang`. Pass the same string every time.
   */
  blockClassName?: string | undefined;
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
  inheritedDir = "ltr",
  blockClassName,
  components,
  onBlockRender,
}: MarkdownProps) => {
  const blocks = useMemo(() => splitBlocks(text), [text]);

  // Each Block's `dir` is a string, so a Final block's props stay the same
  // while the Live block settles.
  const dirs = getBlockDirs(text, {
    inherited: inheritedDir,
    isStreaming,
    shouldKeepLineBreaks,
  });

  return toBlockProps(blocks, isStreaming).map((block, index) => (
    <MarkdownBlock
      key={block.blockKey}
      {...block}
      dir={dirs[index] ?? inheritedDir}
      className={blockClassName}
      shouldKeepLineBreaks={shouldKeepLineBreaks}
      components={components}
      onBlockRender={onBlockRender}
    />
  ));
};
