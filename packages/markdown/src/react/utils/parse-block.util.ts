import type { Root } from "hast";
import type { Options } from "remark-rehype";

import { createProcessor } from "../../utils/create-processor.util";
import { lineBreakHandler } from "./line-break-handler.util";
import { rehypeMath } from "./rehype-math.util";
import { rehypeShiftHeadings } from "./rehype-shift-headings.util";

/** The shared reading of Markdown, and then what only the drawing needs. */
const createRenderProcessor = (handlers?: Options["handlers"]) =>
  createProcessor(handlers)
    .use(rehypeShiftHeadings)
    // Last, so that nothing above walks through what KaTeX draws.
    .use(rehypeMath);

const processor = createRenderProcessor();
const lineBreakProcessor = createRenderProcessor({ text: lineBreakHandler });

/**
 * One Block's Markdown as an HTML tree. Every option is required, because these
 * arguments are the parse cache's key.
 */
export const parseBlock = (
  source: string,
  shouldKeepLineBreaks: boolean,
): Root => {
  const chosen = shouldKeepLineBreaks ? lineBreakProcessor : processor;

  // `rehypeMath` reads the source too.
  return chosen.runSync(chosen.parse(source), source);
};
