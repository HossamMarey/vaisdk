import type { Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { memo } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

import type { MarkdownComponents } from "../types/markdown-components.types";

interface BlockContentProps {
  /** The Block's Markdown, parsed. */
  tree: Root;
  components: MarkdownComponents | undefined;
}

/**
 * A Block's Markdown, drawn. It renders again only when its tree or
 * `components` change, so not when its Block stops being the Live block.
 */
export const BlockContent = memo(function BlockContent({
  tree,
  components,
}: BlockContentProps) {
  return toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    passNode: true,
    ignoreInvalidStyle: true,
    ...(components ? { components } : {}),
  });
});
