import type { TextDir } from "@sahm/shared";

import { splitBlocks } from "../../utils/split-blocks.util";
import type { BlockRenderListener } from "../types/block-render-listener.types";
import type { MarkdownComponents } from "../types/markdown-components.types";
import { getBlockDirs } from "../utils/get-block-dirs.util";
import { toBlockProps } from "../utils/to-block-props.util";
import { NaiveBlock } from "./naive-block";

interface NaiveMarkdownProps {
  text: string;
  isStreaming?: boolean;
  inheritedDir?: TextDir;
  blockClassName?: string | undefined;
  components?: MarkdownComponents | undefined;
  onBlockRender?: BlockRenderListener | undefined;
}

/**
 * What `Markdown` would be with nothing remembered: every Block is parsed and
 * drawn again whenever the text changes. The HTML is the same. It's only there
 * for the bench page to measure `Markdown` against.
 */
export const NaiveMarkdown = ({
  text,
  isStreaming = false,
  inheritedDir = "ltr",
  blockClassName,
  components,
  onBlockRender,
}: NaiveMarkdownProps) => {
  const blocks = splitBlocks(text);

  const dirs = getBlockDirs(text, {
    inherited: inheritedDir,
    isStreaming,
    isCached: false,
  });

  return toBlockProps(blocks, isStreaming).map((block, index) => (
    <NaiveBlock
      key={block.blockKey}
      {...block}
      dir={dirs[index] ?? inheritedDir}
      className={blockClassName}
      components={components}
      onBlockRender={onBlockRender}
    />
  ));
};
