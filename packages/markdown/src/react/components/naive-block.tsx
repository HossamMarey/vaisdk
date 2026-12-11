import { repairIncomplete } from "../../utils/repair-incomplete.util";
import { useReportBlockRender } from "../hooks/use-report-block-render";
import { MarkdownBlockContext } from "../store/markdown-block-context";
import type { BlockRenderListener } from "../types/block-render-listener.types";
import type { MarkdownComponents } from "../types/markdown-components.types";
import { parseBlock } from "../utils/parse-block.util";
import { BlockContent } from "./block-content";

interface NaiveBlockProps {
  blockKey: number;
  source: string;
  isLive: boolean;
  components: MarkdownComponents | undefined;
  onBlockRender: BlockRenderListener | undefined;
}

/** `MarkdownBlock` without `memo`, and parsing past the parse cache. */
export const NaiveBlock = ({
  blockKey,
  source,
  isLive,
  components,
  onBlockRender,
}: NaiveBlockProps) => {
  useReportBlockRender(blockKey, isLive, onBlockRender);
  // A new tree every time, so `BlockContent` draws all of it again.
  const tree = parseBlock(isLive ? repairIncomplete(source) : source, false);

  return (
    <MarkdownBlockContext value={{ source, isLive }}>
      <div data-markdown-block="" data-live={isLive ? "" : undefined}>
        <BlockContent tree={tree} components={components} />
      </div>
    </MarkdownBlockContext>
  );
};
