import type { ReactNode } from "react";

import type { MarkdownElementProps } from "@sahm/markdown/react";

interface InlineCodeProps extends MarkdownElementProps {
  children?: ReactNode;
}

/** `dir` isolates it, so it doesn't reorder the sentence around it. */
export const InlineCode = ({ children, node }: InlineCodeProps) => (
  <code
    // Math that couldn't be drawn is still math, which find leaves out.
    data-find-skip={node?.properties.dataTex ? "" : undefined}
    dir="ltr"
    lang="en"
    className="rounded-sm bg-code-bg px-xs font-code text-code text-on-code"
  >
    {children}
  </code>
);
