const PROSE_TAGS = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6"]);
const CONTAINER_TAGS = new Set(["UL", "OL", "BLOCKQUOTE"]);
const NON_PROSE_BLOCK_TAGS = new Set(["DIV", "PRE", "TABLE", "HR"]);

/**
 * Finds the deepest trailing prose element inside a Live block so the streaming
 * caret can attach inline at its end regardless of nesting depth (nested lists,
 * quoted lists, nested blockquotes). Falls back to `root` for non-prose blocks.
 */
export const findLiveTail = (root: HTMLElement): HTMLElement => {
  let current: HTMLElement = root;

  while (true) {
    const last = current.lastElementChild;

    if (!(last instanceof HTMLElement)) {
      return current;
    }
    if (PROSE_TAGS.has(last.tagName)) {
      return last;
    }
    if (CONTAINER_TAGS.has(last.tagName)) {
      current = last;
      continue;
    }
    if (last.tagName === "LI") {
      const inner = last.lastElementChild;

      if (
        inner instanceof HTMLElement &&
        (PROSE_TAGS.has(inner.tagName) || CONTAINER_TAGS.has(inner.tagName))
      ) {
        current = last;
        continue;
      }
      if (
        inner instanceof HTMLElement &&
        NON_PROSE_BLOCK_TAGS.has(inner.tagName)
      ) {
        return root;
      }

      return last;
    }

    return root;
  }
};
