import type { Nodes } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

import type {
  MarkdownStyling,
  TextRange,
} from "../types/markdown-styling.interface";

const parser = unified().use(remarkParse).use(remarkGfm);

/**
 * Where a draft's Markdown is, by the same grammar that draws an Answer. Every
 * place is one in `text`, whose lines end in `\n`.
 */
export const readMarkdownStyling = (text: string): MarkdownStyling => {
  const styling: MarkdownStyling = { spans: [], markers: [] };

  /** A stretch between two markers of one length, such as `**bold**`. */
  const addWrapped = (
    scope: TextRange,
    length: number,
    style: MarkdownStyling["spans"][number]["style"],
  ) => {
    const content = { from: scope.from + length, to: scope.to - length };

    styling.spans.push({ ...content, style });
    styling.markers.push(
      { from: scope.from, to: content.from, scope },
      { from: content.to, to: scope.to, scope },
    );
  };

  const visit = (node: Nodes) => {
    const from = node.position?.start.offset;
    const to = node.position?.end.offset;

    if (from === undefined || to === undefined) {
      return;
    }
    if (node.type === "strong") {
      addWrapped({ from, to }, 2, "strong");
    }
    if ("children" in node) {
      node.children.forEach(visit);
    }
  };

  visit(parser.parse(text));
  return styling;
};
