/**
 * Highlights matches with the CSS Custom Highlight API, which marks text
 * without changing it. `globals.css` colors the two names. A browser without
 * it shows no highlights, and find still counts and scrolls.
 */
import { getMatchRanges } from "../utils/get-match-ranges.util";
import type { FindMatch } from "./search-conversation.service";

const ALL_MATCHES = "find-match";
const CURRENT_MATCH = "find-current";

const canHighlight = () =>
  typeof CSS !== "undefined" &&
  "highlights" in CSS &&
  typeof Highlight === "function";

export const clearHighlights = (): void => {
  if (canHighlight()) {
    CSS.highlights.delete(ALL_MATCHES);
    CSS.highlights.delete(CURRENT_MATCH);
  }
};

/** Highlights every match in the Messages drawn inside `area`. */
export const highlightMatches = (
  area: HTMLElement,
  needle: string,
  current: FindMatch | undefined,
): void => {
  if (!canHighlight()) {
    return;
  }
  const all = new Highlight();
  const highlighted = new Highlight();
  // Drawn over the other, which covers it too.
  highlighted.priority = 1;

  for (const row of area.querySelectorAll<HTMLElement>("[data-message-id]")) {
    const ranges = getMatchRanges(row, needle);

    ranges.forEach((range) => all.add(range));
    if (current && row.dataset.messageId === current.messageId) {
      const range = ranges[current.ordinal];

      if (range) {
        highlighted.add(range);
      }
    }
  }
  CSS.highlights.set(ALL_MATCHES, all);
  CSS.highlights.set(CURRENT_MATCH, highlighted);
};
