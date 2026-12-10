import { useContext } from "react";

import { MarkdownBlockContext } from "../store/markdown-block-context";
import type { MarkdownBlockInfo } from "../types/markdown-block-info.interface";

/**
 * The Block a component is drawn in. A component that calls this renders again
 * when its Block stops being the Live block.
 */
export const useMarkdownBlock = (): MarkdownBlockInfo => {
  const block = useContext(MarkdownBlockContext);

  if (!block) {
    throw new Error("useMarkdownBlock works only inside <Markdown>.");
  }

  return block;
};
