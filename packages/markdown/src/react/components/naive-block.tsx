import { getDirLang, type TextDir } from "@sahm/shared";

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
  dir: TextDir;
  className: string | undefined;
  components: MarkdownComponents | undefined;
  onBlockRender: BlockRenderListener | undefined;
}

/** `MarkdownBlock` without `memo`, and parsing past the parse cache. */
export const NaiveBlock = ({
  blockKey,
  source,
  isLive,
  dir,
  className,
  components,
  onBlockRender,
}: NaiveBlockProps) => {
  useReportBlockRender(blockKey, isLive, onBlockRender);
  // A new tree every time, so `BlockContent` draws all of it again.
  const tree = parseBlock(isLive ? repairIncomplete(source) : source, false);

  return (
    <MarkdownBlockContext value={{ source, isLive, dir: "ltr" }}>
      <div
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
};
