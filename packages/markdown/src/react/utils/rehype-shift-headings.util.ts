import type { Root, RootContent } from "hast";

const HEADING = /^h([1-5])$/;

const shift = (node: RootContent) => {
  if (node.type !== "element") {
    return;
  }
  const level = HEADING.exec(node.tagName)?.[1];

  if (level !== undefined) {
    node.tagName = `h${Number(level) + 1}`;
  }
  node.children.forEach(shift);
};

/** `#` is a level 2 heading: level 1 is the page's own title. */
export const rehypeShiftHeadings = () => (tree: Root) => {
  tree.children.forEach(shift);
};
