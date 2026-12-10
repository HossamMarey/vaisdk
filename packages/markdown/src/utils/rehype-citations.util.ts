import type { Element, ElementContent, Root, RootContent } from "hast";

/** Matches positive 1-based citation markers such as `[1]` or `[12]`. */
const CITATION_MARKER = /\[([1-9]\d*)\]/g;

/** Elements whose text should never turn into Citations. */
const SKIPPED_TAGS = new Set(["a", "code", "pre", "math", "script", "style"]);

const isSkippedElement = (node: Element): boolean => {
  if (SKIPPED_TAGS.has(node.tagName) || node.properties.dataRawHtml) {
    return true;
  }
  const classes = node.properties.className;

  if (Array.isArray(classes) && classes.includes("katex")) {
    return true;
  }

  return false;
};

const splitCitationText = (value: string): ElementContent[] => {
  CITATION_MARKER.lastIndex = 0;
  let match = CITATION_MARKER.exec(value);

  if (!match) {
    return [{ type: "text", value }];
  }

  const parts: ElementContent[] = [];
  let cursor = 0;

  while (match) {
    if (match.index > cursor) {
      parts.push({ type: "text", value: value.slice(cursor, match.index) });
    }
    const raw = match[0];
    const number = match[1] ?? "";

    parts.push({
      type: "element",
      tagName: "citation-marker",
      properties: { dataCitation: number },
      children: [{ type: "text", value: raw }],
    });
    cursor = match.index + raw.length;
    match = CITATION_MARKER.exec(value);
  }

  if (cursor < value.length) {
    parts.push({ type: "text", value: value.slice(cursor) });
  }

  return parts;
};

const transformNode = (node: ElementContent): ElementContent[] => {
  if (node.type === "text") {
    return splitCitationText(node.value);
  }
  if (node.type !== "element" || isSkippedElement(node)) {
    return [node];
  }

  return [{ ...node, children: node.children.flatMap(transformNode) }];
};

/**
 * Turns `[n]` citation markers in prose into `<citation-marker>` elements.
 * Markers stay text inside code, links and raw HTML; parsed trees do not
 * depend on Sources.
 */
export const rehypeCitations = () => (tree: Root) => {
  tree.children = tree.children.flatMap<RootContent>((node) =>
    node.type === "doctype" ? [node] : transformNode(node),
  );
};
