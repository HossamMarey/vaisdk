import { memo, useMemo, useRef } from "react";

import { getDirLang, type TextDir } from "@sahm/shared";

import { useLiveTail } from "../hooks/use-live-tail";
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
  dir: TextDir;
  className: string | undefined;
  shouldKeepLineBreaks: boolean;
  components: MarkdownComponents | undefined;
  onBlockRender: BlockRenderListener | undefined;
}

/** One Block, and what the components inside it can know about it. */
export const MarkdownBlock = memo(function MarkdownBlock({
  blockKey,
  source,
  isLive,
  dir,
  className,
  shouldKeepLineBreaks,
  components,
  onBlockRender,
}: MarkdownBlockProps) {
  const block = useMemo(() => ({ source, isLive, dir }), [source, isLive, dir]);
  const tree = useParsedBlock(source, isLive, shouldKeepLineBreaks);
  const blockRef = useRef<HTMLDivElement>(null);
  useReportBlockRender(blockKey, isLive, onBlockRender);
  useLiveTail(blockRef, isLive, tree);

  return (
    <MarkdownBlockContext value={block}>
      <div
        ref={blockRef}
        data-markdown-block=""
        data-live={isLive ? "" : undefined}
        dir={dir}
        lang={getDirLang(dir)}
        className={className}
      >
        <BlockContent tree={tree} components={components} />
      </div>
    </MarkdownBlockContext>
  );
});
