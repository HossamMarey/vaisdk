import type { ReactNode } from "react";

interface InlineCodeProps {
  children?: ReactNode;
  /** Set on the TeX of math that couldn't be drawn. */
  "data-tex"?: boolean;
}

/** `dir` isolates it, so it doesn't reorder the sentence around it. */
export const InlineCode = ({
  children,
  "data-tex": isTex,
}: InlineCodeProps) => (
  <code
    // Find leaves math out.
    data-find-skip={isTex ? "" : undefined}
    dir="ltr"
    lang="en"
    className="rounded-sm bg-code-bg px-xs font-code text-code text-on-code"
  >
    {children}
  </code>
);
