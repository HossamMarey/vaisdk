import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype, { type Options } from "remark-rehype";
import { unified } from "unified";

import { rawHtmlHandler } from "./raw-html-handler.util";
import { rehypeCitations } from "./rehype-citations.util";
import { rehypeSafeLinks } from "./rehype-safe-links.util";
import { remarkKeepPrices } from "./remark-keep-prices.util";
import { remarkNoReferences } from "./remark-no-references.util";

/**
 * How a Block's Markdown is read, as an HTML tree. The renderer and
 * `getReadableText` both start here, so they agree on what a person reads.
 * A plugin that changes that goes here: `remark-*` ones before `remarkRehype`,
 * `rehype-*` ones after it. One that only changes the drawing goes in the
 * renderer.
 */
export const createProcessor = (handlers?: Options["handlers"]) =>
  unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkKeepPrices)
    .use(remarkNoReferences)
    .use(remarkRehype, { handlers: { html: rawHtmlHandler, ...handlers } })
    .use(rehypeSafeLinks)
    .use(rehypeCitations);
