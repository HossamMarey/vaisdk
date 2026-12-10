/** What a line needs for a table, and how much of it is there. */
export interface TableCut {
  /** How many of the lines to show. */
  kept: number;
  /** Whether those end in a table, rather than the words before one. */
  isTable: boolean;
}

/** The line under a table's header, such as `| --- | :-: |`. */
const DELIMITER = /^\|?(?:\s*:?-+:?\s*\|)*(?:\s*:?-+:?)?\s*$/;
/** What may still grow into that line. */
const HALF_DELIMITER = /^[|:\- \t]*$/;
const CLOSING_PIPE = /(?<!\\)\|\s*$/;

const countCells = (row: string) =>
  row
    .trim()
    .replace(/^\|/, "")
    .replace(CLOSING_PIPE, "")
    .split(/(?<!\\)\|/).length;

const isHeader = (header: string, under: string | undefined) =>
  under !== undefined &&
  header.includes("|") &&
  under.includes("|") &&
  under.includes("-") &&
  DELIMITER.test(under) &&
  countCells(under) === countCells(header);

/**
 * Where to cut a half-written table row off the end of these lines. Undefined
 * when they don't end in a table, or in the start of one.
 */
export const findTableCut = (lines: string[]): TableCut | undefined => {
  const header = lines.findIndex((line, at) => isHeader(line, lines[at + 1]));

  if (header !== -1) {
    const row = lines.at(-1)!;
    // Its last cell is closed. A table written without pipes at the sides never
    // says so, and its last row waits for the next one.
    const isComplete =
      lines.length === header + 2 ||
      (CLOSING_PIPE.test(row) && countCells(row) >= countCells(lines[header]!));

    return {
      kept: isComplete ? lines.length : lines.length - 1,
      isTable: true,
    };
  }
  const [before = "", last = ""] =
    lines.length > 1 ? lines.slice(-2) : ["", ...lines];

  if (before.includes("|") && HALF_DELIMITER.test(last)) {
    if (before.startsWith("|") || last.includes("|")) {
      return { kept: lines.length - 2, isTable: false };
    }
  }

  return last.startsWith("|")
    ? { kept: lines.length - 1, isTable: false }
    : undefined;
};
