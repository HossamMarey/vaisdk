import type { Element, Root, RootContent } from "hast";

import { BREAKING_TAGS } from "./get-readable-text.util";

/** The elements that hold no prose: code, and the address a link is drawn as. */
const NOT_PROSE = new Set(["code", "pre"]);

/** A table's cells, which are one line with the rest of their row. */
const CELLS = new Set(["td", "th"]);

/** A link whose text is its own address, not words. */
const ADDRESS = /^(?:https?:\/\/|www\.|mailto:)/i;

const getText = (node: Root | RootContent): string =>
  node.type === "text"
    ? node.value
    : "children" in node
      ? node.children.map(getText).join("")
      : "";

/**
 * Whether what's inside this element is prose: not code, not a link that's only
 * an address, and not anything that already sets a direction of its own, such as
 * math, which is an LTR island.
 */
const isProse = (element: Element): boolean =>
  !NOT_PROSE.has(element.tagName) &&
  element.properties.dir === undefined &&
  !(element.tagName === "a" && ADDRESS.test(getText(element).trim()));

/** Reads `node` into `pieces`, the last of which is still open. */
const read = (node: Root | RootContent, pieces: string[]): void => {
  if (node.type === "text") {
    pieces[pieces.length - 1] += node.value;
    return;
  }
  if (node.type !== "root" && !(node.type === "element" && isProse(node))) {
    return;
  }
  const isCell = node.type === "element" && CELLS.has(node.tagName);
  const isBreaking =
    node.type === "element" &&
    !isCell &&
    (BREAKING_TAGS.has(node.tagName) || node.tagName === "br");

  if (isBreaking) {
    pieces.push("");
  }
  // Words in two cells aren't one word.
  if (isCell) {
    pieces[pieces.length - 1] += " ";
  }
  for (const child of node.children) {
    read(child, pieces);
  }
  if (isBreaking) {
    pieces.push("");
  }
};

/**
 * The same prose, line by line: a new line at each line break and each element
 * that breaks the line, so a table's row is one. Some are empty.
 */
export const readProseLines = (tree: Root): string[] => {
  const pieces = [""];

  read(tree, pieces);

  return pieces;
};

/**
 * The words of a Block's tree that decide its direction: its prose, with the
 * code, the links' addresses and the math left out, which a person doesn't read
 * as words. (A Citation is a number, so it has no letters to count.)
 */
export const readProseText = (tree: Root): string =>
  readProseLines(tree).join(" ");
