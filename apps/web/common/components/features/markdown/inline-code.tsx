import type { ReactNode } from "react";

interface InlineCodeProps {
  children?: ReactNode;
}

/** `dir` isolates it, so it doesn't reorder the sentence around it. */
export const InlineCode = ({ children }: InlineCodeProps) => (
  <code
    dir="ltr"
    lang="en"
    className="rounded-sm bg-code-bg px-xs font-code text-code text-on-code"
  >
    {children}
  </code>
);
