import type { Link, Nodes } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

import type {
  MarkdownStyling,
  SpanStyle,
  TextRange,
} from "../types/markdown-styling.interface";

const parser = unified().use(remarkParse).use(remarkGfm);

/** The end of a link, such as `](https://example.com "Title")`, in parts. */
const LINK_END = /^(\]\(\s*<?)([^\s>]*?)(>?(?:\s+["'(][\s\S]*)?\s*\))$/;

/**
 * Where a draft's Markdown is, by the same grammar that draws an Answer. Every
 * place is one in `text`, whose lines end in `\n`.
 */
export const readMarkdownStyling = (text: string): MarkdownStyling => {
  const styling: MarkdownStyling = { spans: [], markers: [] };

  const addSpan = (from: number, to: number, style: SpanStyle) => {
    if (from < to) {
      styling.spans.push({ from, to, style });
    }
  };

  const addMarker = (from: number, to: number, scope: TextRange) => {
    if (from < to) {
      styling.markers.push({ from, to, scope });
    }
  };

  /** A stretch between two markers of one length, such as `**bold**`. */
  const addWrapped = (scope: TextRange, length: number, style: SpanStyle) => {
    const { from, to } = scope;

    addSpan(from + length, to - length, style);
    addMarker(from, from + length, scope);
    addMarker(to - length, to, scope);
  };

  /** How many times `character` is repeated at a place. */
  const countAt = (from: number, character: string) => {
    let count = 0;

    while (text[from + count] === character) {
      count += 1;
    }
    return count;
  };

  const addLink = (link: Link, scope: TextRange) => {
    const { from, to } = scope;

    if (text[from] === "[") {
      const textEnd = link.children.at(-1)?.position?.end.offset;

      // With no text, hiding the markers would leave nothing to see.
      if (textEnd === undefined) {
        return;
      }
      const [, before = "", url = ""] =
        LINK_END.exec(text.slice(textEnd, to)) ?? [];

      addSpan(from + 1, textEnd, "linkText");
      addSpan(
        textEnd + before.length,
        textEnd + before.length + url.length,
        "url",
      );
      addMarker(from, from + 1, scope);
      addMarker(textEnd, to, scope);
      return;
    }
    // An address on its own, with or without `<` and `>` around it.
    const length = text[from] === "<" ? 1 : 0;

    addWrapped(scope, length, "linkText");
    addSpan(from + length, to - length, "url");
  };

  const visit = (node: Nodes) => {
    const from = node.position?.start.offset;
    const to = node.position?.end.offset;

    if (from === undefined || to === undefined) {
      return;
    }
    const scope = { from, to };

    switch (node.type) {
      case "strong":
        addWrapped(scope, 2, "strong");
        break;
      case "emphasis":
        addWrapped(scope, 1, "emphasis");
        break;
      case "delete":
        addWrapped(scope, countAt(from, "~"), "strikethrough");
        break;
      case "inlineCode":
        addWrapped(scope, countAt(from, "`"), "inlineCode");
        break;
      case "link":
        addLink(node, scope);
        break;
    }
    if ("children" in node) {
      node.children.forEach(visit);
    }
  };

  visit(parser.parse(text));
  return styling;
};
