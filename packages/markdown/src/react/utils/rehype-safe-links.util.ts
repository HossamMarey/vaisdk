import type { Element, ElementContent, Root } from "hast";

/** The only addresses that are clickable. */
const SAFE_ADDRESS = /^(?:https?|mailto):/i;

/** A link opens a new tab that can't reach back to this one. */
const NEW_TAB = { target: "_blank", rel: ["noopener", "noreferrer"] };

const secure = (node: ElementContent, isInLink: boolean): ElementContent[] => {
  if (node.type !== "element") {
    return [node];
  }
  if (node.tagName === "img") {
    return [replaceImage(node, isInLink)];
  }
  const href = String(node.properties.href ?? "");
  const isLink = node.tagName === "a";
  const isSafeLink = isLink && SAFE_ADDRESS.test(href);
  const children = node.children.flatMap((child) =>
    secure(child, isInLink || isSafeLink),
  );

  if (isSafeLink) {
    return [
      { ...node, properties: { ...node.properties, ...NEW_TAB }, children },
    ];
  }

  // An unsafe link leaves only its words.
  return isLink ? children : [{ ...node, children }];
};

/**
 * An image loads nothing: it becomes a link with its alt text. Inside a link,
 * or at an unsafe address, only the words are left.
 */
const replaceImage = (image: Element, isInLink: boolean): ElementContent => {
  const src = String(image.properties.src ?? "");
  const text = {
    type: "text" as const,
    value: String(image.properties.alt || src),
  };

  if (isInLink || !SAFE_ADDRESS.test(src)) {
    return text;
  }

  return {
    type: "element",
    tagName: "a",
    properties: { href: src, ...NEW_TAB },
    children: [text],
    position: image.position,
  };
};

/** Keeps an Answer from running anything or loading anything from elsewhere. */
export const rehypeSafeLinks = () => (tree: Root) => {
  tree.children = tree.children.flatMap((node) =>
    node.type === "doctype" ? [] : secure(node, false),
  );
};
