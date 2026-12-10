import type { Root } from "hast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

import { rehypeCitations } from "../../utils/rehype-citations.util";
import { rawHtmlHandler } from "./raw-html-handler.util";
import { rehypeSafeLinks } from "./rehype-safe-links.util";
import { rehypeShiftHeadings } from "./rehype-shift-headings.util";
import { remarkNoReferences } from "./remark-no-references.util";

/**
 * The pipeline from a Block's Markdown to HTML. A new plugin goes here:
 * `remark-*` ones before `remarkRehype`, `rehype-*` ones after it.
 */
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkNoReferences)
  .use(remarkRehype, { handlers: { html: rawHtmlHandler } })
  .use(rehypeSafeLinks)
  .use(rehypeShiftHeadings)
  .use(rehypeCitations);

/** One Block's Markdown as an HTML tree. */
export const parseBlock = (source: string): Root =>
  processor.runSync(processor.parse(source));
