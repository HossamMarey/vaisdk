import type { MarkdownElementProps } from "@sahm/markdown/react";

const BLOCKQUOTE_PREFIX = /^[ \t]*>[ \t]?/;

const stripContainerPrefix = (
  line: string,
  blockquoteDepth: number,
  indent: number,
): string => {
  let rest = line;

  for (let depth = 0; depth < blockquoteDepth; depth += 1) {
    rest = rest.replace(BLOCKQUOTE_PREFIX, "");
  }

  let removed = 0;

  while (
    removed < indent &&
    (rest.charAt(removed) === " " || rest.charAt(removed) === "\t")
  ) {
    removed += 1;
  }

  return rest.slice(removed);
};

/**
 * Slices a table's own Markdown from its Block's source, stripping any
 * blockquote or list indentation prefix that sits on its continuation lines.
 */
export const extractTableMarkdown = (
  source: string,
  node: MarkdownElementProps["node"],
): string => {
  const startOffset = node?.position?.start.offset;
  const endOffset = node?.position?.end.offset;

  if (startOffset === undefined || endOffset === undefined) {
    return "";
  }

  const raw = source.slice(startOffset, endOffset);
  const lineStart = source.lastIndexOf("\n", startOffset - 1) + 1;
  const firstLinePrefix = source.slice(lineStart, startOffset);

  if (!firstLinePrefix) {
    return raw;
  }

  let remainingPrefix = firstLinePrefix;
  let blockquoteDepth = 0;

  while (BLOCKQUOTE_PREFIX.test(remainingPrefix)) {
    remainingPrefix = remainingPrefix.replace(BLOCKQUOTE_PREFIX, "");
    blockquoteDepth += 1;
  }

  const indent = remainingPrefix.length;
  const [firstLine = "", ...restLines] = raw.split("\n");

  return [
    firstLine,
    ...restLines.map((line) =>
      stripContainerPrefix(line, blockquoteDepth, indent),
    ),
  ].join("\n");
};
