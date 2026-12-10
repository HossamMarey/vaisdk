import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { memo } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

import type { MarkdownComponents } from "../types/markdown-components.types";
import { parseBlock } from "../utils/parse-block.util";

interface MarkdownBlockProps {
  source: string;
  components: MarkdownComponents | undefined;
}

const BlockContent = ({ source, components }: MarkdownBlockProps) =>
  toJsxRuntime(parseBlock(source), {
    Fragment,
    jsx,
    jsxs,
    passNode: true,
    ignoreInvalidStyle: true,
    ...(components ? { components } : {}),
  });

/** One Block. It renders again only when its source or `components` change. */
export const MarkdownBlock = memo(
  ({ source, components }: MarkdownBlockProps) => (
    <div>
      <BlockContent source={source} components={components} />
    </div>
  ),
);
MarkdownBlock.displayName = "MarkdownBlock";
