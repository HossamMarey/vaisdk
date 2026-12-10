import type { Element, Root, RootContent } from "hast";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

import { rawHtmlHandler } from "./raw-html-handler.util";
import { rehypeCitations } from "./rehype-citations.util";
import { rehypeSafeLinks } from "./rehype-safe-links.util";
import { remarkKeepPrices } from "./remark-keep-prices.util";
import { remarkNoReferences } from "./remark-no-references.util";
import { repairIncomplete } from "./repair-incomplete.util";
import { splitBlocks } from "./split-blocks.util";

/** The renderer's own reading of Markdown, short of drawing math. */
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkKeepPrices)
  .use(remarkNoReferences)
  .use(remarkRehype, { handlers: { html: rawHtmlHandler } })
  .use(rehypeSafeLinks)
  .use(rehypeCitations);

/** Elements whose text is never read together with what's around it. */
const BREAKING_TAGS = new Set([
  "blockquote",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "li",
  "ol",
  "p",
  "pre",
  "table",
  "tbody",
  "td",
  "th",
  "thead",
  "tr",
  "ul",
]);

/** Code fences that are drawn as pictures, and math, which is drawn too. */
const DRAWN_LANGUAGES = new Set([
  "language-chart",
  "language-math",
  "language-mermaid",
]);

/** Whether this element is drawn from its code, so none of it is read. */
const isDrawn = ({ tagName, properties }: Element): boolean =>
  tagName === "code" &&
  [properties.className]
    .flat()
    .some((name) => DRAWN_LANGUAGES.has(String(name).toLowerCase()));

interface ReadableTextOptions {
  /** While true, the text can still grow, so its last Block gets Repair. */
  isStreaming?: boolean;
  /**
   * Whether a `[n]` marker is shown as a Citation, which isn't read. Left out,
   * every marker is text.
   */
  isCitation?: ((number: number) => boolean) | undefined;
}

/** Reads one Block's tree into `pieces`, the last of which is still open. */
const read = (
  node: Root | RootContent,
  pieces: string[],
  isCitation: ReadableTextOptions["isCitation"],
): void => {
  if (node.type === "text") {
    pieces[pieces.length - 1] += node.value;
    return;
  }
  if (node.type !== "element" && node.type !== "root") {
    return;
  }
  if (
    node.type === "element" &&
    (isDrawn(node) ||
      (node.tagName === "citation-marker" &&
        isCitation?.(Number(node.properties.dataCitation))))
  ) {
    return;
  }
  const isBreaking =
    node.type === "element" && BREAKING_TAGS.has(node.tagName);

  if (isBreaking) {
    pieces.push("");
  }
  for (const child of node.children) {
    read(child, pieces, isCitation);
  }
  if (isBreaking) {
    pieces.push("");
  }
};

/**
 * Parsed Final blocks, so that reading a growing text again parses only what is
 * new. The oldest goes when it's full.
 */
const parsed = new Map<string, Root>();
const MAX_PARSED_BLOCKS = 500;

const parse = (source: string, isLive: boolean): Root => {
  const kept = parsed.get(source);

  if (kept) {
    return kept;
  }
  const tree = processor.runSync(processor.parse(source));

  // The Live block's text is about to change.
  if (!isLive) {
    parsed.set(source, tree);
    if (parsed.size > MAX_PARSED_BLOCKS) {
      parsed.delete(parsed.keys().next().value ?? "");
    }
  }
  return tree;
};

/**
 * What a person reads in a stretch of Markdown, such as one text part of a
 * Message: its prose, tables and code. Left out are Markdown markers, link
 * addresses, math, diagrams, charts and Citations.
 *
 * It comes in pieces, one for each paragraph, heading, list item, table cell or
 * code block, in order, so that what a search finds stays inside one of them.
 */
export const getReadableText = (
  markdown: string,
  { isStreaming = false, isCitation }: ReadableTextOptions = {},
): string[] =>
  splitBlocks(markdown).flatMap(({ source }, index, blocks) => {
    const isLive = isStreaming && index === blocks.length - 1;
    const trimmed = source.trimEnd();
    const pieces = [""];

    read(
      parse(isLive ? repairIncomplete(trimmed) : trimmed, isLive),
      pieces,
      isCitation,
    );

    return pieces.map((piece) => piece.trim()).filter(Boolean);
  });
