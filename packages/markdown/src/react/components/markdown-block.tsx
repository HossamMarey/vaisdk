import { memo, useMemo } from "react";

import { useParsedBlock } from "../hooks/use-parsed-block";
import { useReportBlockRender } from "../hooks/use-report-block-render";
import { MarkdownBlockContext } from "../store/markdown-block-context";
import type { BlockRenderListener } from "../types/block-render-listener.types";
import type { MarkdownComponents } from "../types/markdown-components.types";
import { BlockContent } from "./block-content";

interface MarkdownBlockProps {
  blockKey: number;
  source: string;
  isLive: boolean;
  shouldKeepLineBreaks: boolean;
  components: MarkdownComponents | undefined;
  onBlockRender: BlockRenderListener | undefined;
}

/** One Block, and what the components inside it can know about it. */
export const MarkdownBlock = memo(function MarkdownBlock({
  blockKey,
  source,
  isLive,
  shouldKeepLineBreaks,
  components,
  onBlockRender,
}: MarkdownBlockProps) {
  const block = useMemo(() => ({ source, isLive }), [source, isLive]);
  const tree = useParsedBlock(source, isLive, shouldKeepLineBreaks);
  useReportBlockRender(blockKey, isLive, onBlockRender);

  return (
    <MarkdownBlockContext value={block}>
      <div data-markdown-block="" data-live={isLive ? "" : undefined}>
        <BlockContent tree={tree} components={components} />
      </div>
    </MarkdownBlockContext>
  );
});
