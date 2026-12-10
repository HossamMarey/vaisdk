/** A line of a Block. */
export interface Line {
  /** Where it starts in the source. */
  start: number;
  text: string;
  /** Its quote and list markers, with the spaces around them. */
  prefix: string;
}

/** What a Block ends in, and the line that starts on. */
export type BlockEnd =
  /** A code fence that isn't closed yet. */
  | { type: "fence"; lines: Line[]; first: number; marker: string }
  /** A math block that isn't closed yet. */
  | { type: "math"; lines: Line[]; first: number }
  /** A paragraph, heading, list item or table: the words that can still grow. */
  | { type: "text"; lines: Line[]; first: number }
  /** Something that needs no Repair, such as a code fence that is closed. */
  | { type: "complete" };

/** A fence or math block that the lines so far haven't closed. */
interface Open {
  type: "fence" | "math";
  first: number;
  marker: string;
  quoteDepth: number;
  /** Where the list item it's in has its words, or 0 outside a list. */
  listColumn: number;
}

const QUOTE_MARKERS = /^(?:[ \t]{0,3}> ?)*/;
const CONTAINER_MARKERS =
  /^(?:[ \t]*(?:>|(?:[-+*]|\d{1,9}[.)])(?=[ \t]|$)))*[ \t]*/;
const FENCE = /^(?:`{3,}(?=[^`]*$)|~{3,})/;
const MATH_OPENING = /^\$\$[^$]*$/;
const DIVIDER = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const HEADING = /^#{1,6}(?:\s|$)/;

/** Whether `rest`, a line without its quote markers, closes what's open. */
const isClosing = ({ type, marker }: Open, rest: string): boolean => {
  // `\s` at the end, for the `\r` of a Windows line end.
  if (type === "math") {
    return /^[ \t]*\$\$+\s*$/.test(rest);
  }
  const run = /^[ \t]*(`+|~+)\s*$/.exec(rest)?.[1];

  return run?.[0] === marker[0] && (run?.length ?? 0) >= marker.length;
};

/**
 * Reads a Block's Markdown line by line, through its quotes and lists, to find
 * what it ends in. Only the end of a growing Block can be half-written.
 */
export const readBlockEnd = (source: string): BlockEnd => {
  const lines: Line[] = [];
  let start = 0;
  let open: Open | undefined;
  /** The line the current stretch of words starts on. */
  let first: number | undefined;
  let listColumn = 0;
  let quoteDepth = 0;
  let isAfterBlank = true;
  let isAfterHeading = false;

  for (const [index, text] of source.split("\n").entries()) {
    const prefix = CONTAINER_MARKERS.exec(text)?.[0] ?? "";
    const line = { start, text, prefix };
    lines.push(line);
    start += text.length + 1;

    const quotes = QUOTE_MARKERS.exec(text)?.[0] ?? "";
    const depth = quotes.split(">").length - 1;
    const rest = text.slice(quotes.length);
    const indent = rest.length - rest.trimStart().length;
    const isBlank = rest.trim() === "";

    if (open) {
      // Leaving the quote or list item it's in closes it too.
      const isOutside =
        depth < open.quoteDepth || (!isBlank && indent < open.listColumn);

      if (!isOutside) {
        if (isClosing(open, rest)) {
          open = undefined;
        }
        continue;
      }
      open = undefined;
    }
    if (isBlank) {
      first = undefined;
      isAfterBlank = true;
      continue;
    }
    // Indented code. It stays "after a blank line" for the code lines after it.
    if (isAfterBlank && indent >= listColumn + 4) {
      first = undefined;
      continue;
    }
    if (DIVIDER.test(rest)) {
      first = undefined;
      isAfterBlank = false;
      continue;
    }
    const content = text.slice(prefix.length);
    const column = prefix.length - quotes.length;
    const hasListMarker = /[-+*.)]/.test(prefix);

    if (hasListMarker) {
      listColumn = column;
    } else if (column < listColumn) {
      const isListOver = isAfterBlank || FENCE.test(content);
      listColumn = isListOver ? 0 : listColumn;
    }
    isAfterBlank = false;

    const fence = FENCE.exec(content)?.[0];

    if (fence !== undefined || MATH_OPENING.test(content)) {
      open = {
        type: fence === undefined ? "math" : "fence",
        first: index,
        marker: fence ?? "$$",
        quoteDepth: depth,
        listColumn,
      };
      first = undefined;
      continue;
    }
    const isHeading = HEADING.test(content);
    const isNewStretch =
      isHeading || isAfterHeading || hasListMarker || depth > quoteDepth;

    if (first === undefined || isNewStretch) {
      first = index;
    }
    quoteDepth = depth;
    isAfterHeading = isHeading;
  }

  if (open) {
    return { ...open, lines };
  }

  return first === undefined
    ? { type: "complete" }
    : { type: "text", lines, first };
};
