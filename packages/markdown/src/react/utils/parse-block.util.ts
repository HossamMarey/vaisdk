import type { Root } from "hast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype, { type Options } from "remark-rehype";
import { unified } from "unified";

import { rehypeCitations } from "../../utils/rehype-citations.util";
import { lineBreakHandler } from "./line-break-handler.util";
import { rawHtmlHandler } from "./raw-html-handler.util";
import { rehypeSafeLinks } from "./rehype-safe-links.util";
import { rehypeShiftHeadings } from "./rehype-shift-headings.util";
import { remarkNoReferences } from "./remark-no-references.util";

/**
 * The pipeline from a Block's Markdown to HTML. A new plugin goes here:
 * `remark-*` ones before `remarkRehype`, `rehype-*` ones after it.
 */
const createProcessor = (handlers: Options["handlers"]) =>
  unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkNoReferences)
    .use(remarkRehype, { handlers })
    .use(rehypeSafeLinks)
    .use(rehypeShiftHeadings)
    .use(rehypeCitations);

const processor = createProcessor({ html: rawHtmlHandler });
const lineBreakProcessor = createProcessor({
  html: rawHtmlHandler,
  text: lineBreakHandler,
});

/**
 * One Block's Markdown as an HTML tree. Every option is required, because these
 * arguments are the parse cache's key.
 */
export const parseBlock = (
  source: string,
  shouldKeepLineBreaks: boolean,
): Root => {
  const chosen = shouldKeepLineBreaks ? lineBreakProcessor : processor;

  return chosen.runSync(chosen.parse(source));
};
