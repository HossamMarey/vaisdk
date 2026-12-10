import { splitBlocks } from "../../utils/split-blocks.util";
import type { BlockRenderListener } from "../types/block-render-listener.types";
import type { MarkdownComponents } from "../types/markdown-components.types";
import { toBlockProps } from "../utils/to-block-props.util";
import { NaiveBlock } from "./naive-block";

interface NaiveMarkdownProps {
  text: string;
  isStreaming?: boolean;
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
  components,
  onBlockRender,
}: NaiveMarkdownProps) => {
  const blocks = splitBlocks(text);

  return toBlockProps(blocks, isStreaming).map((block) => (
    <NaiveBlock
      key={block.blockKey}
      {...block}
      components={components}
      onBlockRender={onBlockRender}
    />
  ));
};
