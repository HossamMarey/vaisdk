import type { MarkdownElementProps } from "@sahm/markdown/react";

/**
 * A code block. It reads the code from its node, because its `children` would
 * be drawn as inline code. Code is an LTR island.
 */
export const CodeBlock = ({ node }: MarkdownElementProps) => {
  const [code] = node?.children ?? [];
  const text =
    code?.type === "element"
      ? code.children
          .map((child) => (child.type === "text" ? child.value : ""))
          .join("")
      : "";

  return (
    <pre
      dir="ltr"
      lang="en"
      className="overflow-x-auto rounded-md border border-border bg-code-bg p-lg text-start font-code text-code leading-code text-on-code"
    >
      <code>{text}</code>
    </pre>
  );
};
