import type { Heading, Link, Nodes } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

import type {
  MarkdownLine,
  MarkdownStyling,
  SpanStyle,
  TextRange,
} from "../types/markdown-styling.interface";
import { indexLines } from "./index-lines.util";

const parser = unified().use(remarkParse).use(remarkGfm);

/** The end of a link, such as `](https://example.com "Title")`, in parts. */
const LINK_END = /^(\]\(\s*<?)([^\s>]*?)(>?(?:\s+["'(][\s\S]*)?\s*\))$/;

const QUOTE_MARKER = /^[ \t]*>[ \t]?/;

/**
 * Where a draft's Markdown is, by the same grammar that draws an Answer. Every
 * place is one in `text`, whose lines end in `\n`.
 */
export const readMarkdownStyling = (text: string): MarkdownStyling => {
  const styling: MarkdownStyling = { spans: [], markers: [], lines: [] };
  const { lineAt, startOf, endOf } = indexLines(text);

  const addSpan = (from: number, to: number, style: SpanStyle) => {
    if (from < to) {
      styling.spans.push({ from, to, style });
    }
  };

  const addMarker = (
    from: number,
    to: number,
    scope: TextRange,
    isBullet = false,
  ) => {
    if (from < to) {
      styling.markers.push({ from, to, scope, isBullet });
    }
  };

  /** Marks every line that a quote or a code block is on. */
  const addLines = ({ from, to }: TextRange, kind: MarkdownLine["kind"]) => {
    const first = lineAt(from);
    const last = lineAt(to);

    for (let index = first; index <= last; index += 1) {
      styling.lines.push({
        index,
        kind,
        isFirst: index === first,
        isLast: index === last,
      });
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
      const urlStart = textEnd + before.length;

      addSpan(from + 1, textEnd, "linkText");
      addSpan(urlStart, urlStart + url.length, "url");
      addMarker(from, from + 1, scope);
      addMarker(textEnd, to, scope);
      return;
    }
    // An address on its own, with or without `<` and `>` around it.
    const length = text[from] === "<" ? 1 : 0;

    addWrapped(scope, length, "linkText");
    addSpan(from + length, to - length, "url");
  };

  const addHeading = (
    { depth, children }: Heading,
    { from, to }: TextRange,
  ) => {
    // A heading made by underlining a line is left as typed: a `-` on its own,
    // on the way to a list, would turn the line above into one.
    if (text[from] !== "#") {
      return;
    }
    const source = text.slice(from, to);
    const opening = /^#+[ \t]*/.exec(source)?.[0].length ?? 0;
    const closing = /[ \t]+#+[ \t]*$/.exec(source)?.[0].length ?? 0;

    addSpan(
      from,
      to,
      depth === 1 ? "heading1" : depth === 2 ? "heading2" : "heading3",
    );
    if (children.length > 0) {
      const scope = { from: startOf(lineAt(from)), to };

      addMarker(from, from + opening, scope);
      addMarker(to - closing, to, scope);
    }
  };

  const addListItem = ({ from }: TextRange) => {
    const marker = /^(?:[-+*]|\d{1,9}[.)])/.exec(text.slice(from))?.[0];

    if (marker === undefined) {
      return;
    }
    const to = from + marker.length;

    if (marker.length > 1) {
      addSpan(from, to, "listNumber");
      return;
    }
    const line = lineAt(from);

    addMarker(from, to, { from: startOf(line), to: endOf(line) }, true);
  };

  /** `depth` is how many quotes are around this one. */
  const addQuote = ({ from, to }: TextRange, depth: number) => {
    const scope = { from: startOf(lineAt(from)), to };
    // On a later line, the markers of the quotes around this one come first.
    const outer = new RegExp(`^(?:[ \\t]*>[ \\t]?){${depth}}`);

    for (let line = lineAt(from); line <= lineAt(to); line += 1) {
      const isFirst = line === lineAt(from);
      const start = isFirst ? from : startOf(line);
      const source = text.slice(start, endOf(line));
      const skipped = isFirst ? "" : outer.exec(source)?.[0];

      if (skipped !== undefined) {
        const marker = QUOTE_MARKER.exec(source.slice(skipped.length))?.[0];
        const markerStart = start + skipped.length;

        addMarker(markerStart, markerStart + (marker?.length ?? 0), scope);
      }
    }
    addLines({ from, to }, "quote");
  };

  const addCodeBlock = ({ from, to }: TextRange) => {
    const first = lineAt(from);
    const last = lineAt(to);
    const scope = { from: startOf(first), to };
    const fence = /^(`{3,}|~{3,})/.exec(text.slice(from))?.[0];

    addSpan(from, to, "codeBlock");
    addLines({ from, to }, "code");
    // Indented code has no fences to hide.
    if (fence === undefined) {
      return;
    }
    addMarker(from, endOf(first), scope);
    if (last > first) {
      const closing = new RegExp(
        `^([ \\t>]*)${fence.charAt(0)}{${fence.length},}[ \\t]*$`,
      ).exec(text.slice(startOf(last), to));

      if (closing) {
        addMarker(startOf(last) + (closing[1]?.length ?? 0), to, scope);
      }
    }
  };

  const visit = (node: Nodes, quoteDepth: number) => {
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
      case "heading":
        addHeading(node, scope);
        break;
      case "listItem":
        addListItem(scope);
        break;
      case "blockquote":
        addQuote(scope, quoteDepth);
        break;
      case "code":
        addCodeBlock(scope);
        break;
    }
    if ("children" in node) {
      const depth = quoteDepth + (node.type === "blockquote" ? 1 : 0);

      node.children.forEach((child) => visit(child, depth));
    }
  };

  visit(parser.parse(text), 0);
  return styling;
};
