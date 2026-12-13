import type { Root } from "hast";
import { useLayoutEffect, type RefObject } from "react";

import { findLiveTail } from "../utils/find-live-tail.util";

/**
 * Marks the deepest trailing prose element of a Live block with `data-live-tail`
 * in the DOM so CSS can draw the streaming caret without mutating the cached
 * HAST tree or re-rendering Final blocks.
 */
export const useLiveTail = (
  blockRef: RefObject<HTMLDivElement | null>,
  isLive: boolean,
  tree: Root,
) => {
  useLayoutEffect(() => {
    const root = blockRef.current;

    if (!root || !isLive) {
      return;
    }
    const tail = findLiveTail(root);
    tail.setAttribute("data-live-tail", "");

    return () => {
      tail.removeAttribute("data-live-tail");
    };
  }, [blockRef, isLive, tree]);
};
