import { isValidElement, type ReactNode } from "react";

/** A link whose text is its own address, not words. */
const ADDRESS = /^(?:https?:\/\/|www\.|mailto:)/i;

/**
 * The words in drawn Markdown that decide a line's direction, as
 * `readProseText` reads them from the tree: not inline code, not a link that is
 * only an address, and not anything that sets a direction of its own.
 */
export const readNodeProse = (node: ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(readNodeProse).join("");
  }
  if (!isValidElement<{ children?: ReactNode; dir?: string }>(node)) {
    return "";
  }
  const { children, dir } = node.props;
  const text = readNodeProse(children);

  if (dir !== undefined || node.type === "code" || node.type === "pre") {
    return "";
  }

  return node.type === "a" && ADDRESS.test(text.trim()) ? "" : text;
};
