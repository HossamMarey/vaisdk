import { memo, useMemo } from "react";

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

  return (
    <MarkdownBlockContext value={block}>
      <div data-live={isLive ? "" : undefined}>
        <BlockContent
          source={source}
          shouldKeepLineBreaks={shouldKeepLineBreaks}
          components={components}
        />
      </div>
    </MarkdownBlockContext>
  );
});
