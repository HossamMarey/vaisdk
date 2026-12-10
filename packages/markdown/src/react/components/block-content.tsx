import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { memo } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

import type { MarkdownComponents } from "../types/markdown-components.types";
import { parseBlock } from "../utils/parse-block.util";

interface BlockContentProps {
  /** The Markdown to draw. */
  source: string;
  shouldKeepLineBreaks: boolean;
  components: MarkdownComponents | undefined;
}

/**
 * A Block's Markdown, drawn. It renders again only when its props change, so
 * not when its Block stops being the Live block.
 */
export const BlockContent = memo(function BlockContent({
  source,
  shouldKeepLineBreaks,
  components,
}: BlockContentProps) {
  return toJsxRuntime(parseBlock(source, shouldKeepLineBreaks), {
    Fragment,
    jsx,
    jsxs,
    passNode: true,
    ignoreInvalidStyle: true,
    ...(components ? { components } : {}),
  });
});
