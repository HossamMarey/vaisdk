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
const typeset = (
  math: Element,
  tex: Element,
  isDisplay: boolean,
): ElementContent => {
  const className = [
    "language-math",
    isDisplay ? "math-display" : "math-inline",
  ];
  // KaTeX replaces what's in the tree, so it gets a tree and a copy of its own.
  const tree: Root = {
    type: "root",
    children: [
      math === tex ? { ...tex, properties: { className } } : { ...math },
    ],
  };
  const file = new VFile();
  katex(tree, file);
  const drawn = tree.children as ElementContent[];

  if (file.messages.length === 0 && !drawn.some(hasRefused)) {
    return asIsland(drawn, isDisplay);
  }
  // Marked, so it can still be told from code.
  const source = { ...tex, properties: { dataTex: true } };

  return math === tex ? source : { ...math, children: [source] };
};

/** Math always runs left to right, whatever the Message's direction. */
const asIsland = (children: ElementContent[], isDisplay: boolean): Element => ({
  type: "element",
  tagName: "span",
  properties: {
    dataMath: isDisplay ? "display" : "inline",
    dir: "ltr",
    lang: "en",
    // Wide display math scrolls in its own box, which the keyboard must reach.
    ...(isDisplay ? { tabIndex: 0 } : {}),
  },
  children,
});

const draw = (node: ElementContent, markdown: string): ElementContent => {
  if (node.type !== "element") {
    return node;
  }
  const tex = findTex(node);

  if (!tex) {
    return {
      ...node,
      children: node.children.map((child) => draw(child, markdown)),
    };
  }
  // `$$x$$` is display math even inside a sentence.
  const isDisplay =
    node !== tex || markdown.startsWith("$$", tex.position?.start.offset);

  return typeset(node, tex, isDisplay);
};

/** Draws math with KaTeX. Broken math shows its source, never an error. */
export const rehypeMath = () => (tree: Root, file: VFile) => {
  const markdown = String(file.value);

  tree.children = tree.children.map((node) =>
    node.type === "doctype" ? node : draw(node, markdown),
  );
};
