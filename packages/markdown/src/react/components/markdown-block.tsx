import { memo, useMemo } from "react";

import { useParsedBlock } from "../hooks/use-parsed-block";
import { MarkdownBlockContext } from "../store/markdown-block-context";
import type { MarkdownComponents } from "../types/markdown-components.types";
import { BlockContent } from "./block-content";

interface MarkdownBlockProps {
  source: string;
  isLive: boolean;
  shouldKeepLineBreaks: boolean;
  components: MarkdownComponents | undefined;
}

/** One Block, and what the components inside it can know about it. */
export const MarkdownBlock = memo(function MarkdownBlock({
  source,
  isLive,
  shouldKeepLineBreaks,
  components,
}: MarkdownBlockProps) {
  const block = useMemo(() => ({ source, isLive }), [source, isLive]);
  const tree = useParsedBlock(source, isLive, shouldKeepLineBreaks);

  return (
    <MarkdownBlockContext value={block}>
      <div data-live={isLive ? "" : undefined}>
        <BlockContent tree={tree} components={components} />
      </div>
    </MarkdownBlockContext>
  );
});
