import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { memo } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

import type { MarkdownComponents } from "../types/markdown-components.types";
import { parseBlock } from "../utils/parse-block.util";

interface BlockContentProps {
  /** The Markdown to draw. */
  source: string;
  components: MarkdownComponents | undefined;
}

/**
 * A Block's Markdown, drawn. It renders again only when its source or
 * `components` change, so not when its Block stops being the Live block.
 */
export const BlockContent = memo(function BlockContent({
  source,
  components,
}: BlockContentProps) {
  return toJsxRuntime(parseBlock(source), {
    Fragment,
    jsx,
    jsxs,
    passNode: true,
    ignoreInvalidStyle: true,
    ...(components ? { components } : {}),
  });
});
