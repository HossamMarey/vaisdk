import type { Element, ElementContent, Root } from "hast";
import rehypeKatex from "rehype-katex";
import { VFile } from "vfile";

/**
 * What KaTeX draws in its error color, found by this name for one. It doesn't
 * throw for a command it refuses, only colors it.
 */
const REFUSED = "refused-by-katex";

const katex = rehypeKatex({
  // The commands that load or link to things, such as `\href`.
  trust: false,
  errorColor: REFUSED,
  strict: "ignore",
});

const hasClass = (element: Element, name: string) =>
  [element.properties.className].flat().includes(name);

/** The `code` that holds the TeX, if this element is math. */
const findTex = (element: Element): Element | undefined => {
  const code =
    element.tagName === "pre"
      ? element.children.find((child) => child.type === "element")
      : element;

  return code?.tagName === "code" && hasClass(code, "language-math")
    ? code
    : undefined;
};

const hasRefused = (node: ElementContent): boolean =>
  node.type === "element" &&
  (String(node.properties.style).includes(REFUSED) ||
    node.children.some(hasRefused));

/** The formula, or its TeX as code when KaTeX can't draw all of it. */
const typeset = (math: Element, tex: Element): ElementContent[] => {
  const tree: Root = { type: "root", children: [math] };
  const file = new VFile();
  katex(tree, file);
  const drawn = tree.children as ElementContent[];

  if (file.messages.length === 0 && !drawn.some(hasRefused)) {
    return drawn;
  }
  const source = { ...tex, properties: {} };

  return [math === tex ? source : { ...math, children: [source] }];
};

const draw = (node: ElementContent): ElementContent[] => {
  if (node.type !== "element") {
    return [node];
  }
  const tex = findTex(node);

  return tex
    ? typeset(node, tex)
    : [{ ...node, children: node.children.flatMap(draw) }];
};

/** Draws math with KaTeX. Broken math shows its source, never an error. */
export const rehypeMath = () => (tree: Root) => {
  tree.children = tree.children.flatMap((node) =>
    node.type === "doctype" ? [] : draw(node),
  );
};
