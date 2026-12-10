import type { Options } from "remark-rehype";

type HtmlHandler = NonNullable<NonNullable<Options["handlers"]>["html"]>;

/** What holds whole blocks, as opposed to the words of a sentence. */
const BLOCK_PARENTS = new Set(["root", "blockquote", "listItem"]);

/**
 * Shows raw HTML as the text it is. Standing on its own it gets a paragraph,
 * marked `data-raw-html` so that its line breaks can be kept.
 */
export const rawHtmlHandler: HtmlHandler = (state, node, parent) => {
  const text = { type: "text" as const, value: String(node.value) };

  if (!parent || !BLOCK_PARENTS.has(parent.type)) {
    return text;
  }
  const paragraph = {
    type: "element" as const,
    tagName: "p",
    properties: { dataRawHtml: true },
    children: [text],
  };
  state.patch(node, paragraph);

  return paragraph;
};
