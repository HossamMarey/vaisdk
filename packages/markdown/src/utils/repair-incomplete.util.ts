import { findTableCut } from "./find-table-cut.util";
import { readBlockEnd, type Line } from "./read-block-end.util";
import { repairInline, trimLineEnds } from "./repair-inline.util";

/** A line's prefix as the lines under it write it: no list markers. */
const continuePrefix = ({ prefix }: Line) => prefix.replace(/[^> \t]/g, " ");

/** Closes a code fence, `lines[first]`, that is still open. */
const closeFence = (lines: Line[], first: number, marker: string) => {
  const opening = lines[first]!;
  const last = lines.at(-1)!;
  const run = last.text.replace(/^[> \t]*/, "");
  // A closing fence that is still too short would show as a line of code.
  const isHalfClosed =
    last !== opening &&
    run !== "" &&
    run.length < marker.length &&
    run === marker.charAt(0).repeat(run.length);
  const kept = isHalfClosed ? lines.slice(0, -1) : lines;

  return [
    ...kept.map(({ text }) => text),
    continuePrefix(opening) + marker,
  ].join("\n");
};

/** Whether the fence that `line` opens holds math, which is drawn as such. */
const isMathFence = ({ text, prefix }: Line, marker: string) =>
  /^[ \t]*math(?:\s|$)/.test(text.slice(prefix.length + marker.length));

/** Escapes every character Markdown or math could read as syntax. */
const escape = (text: string) => text.replace(/[!-/:-@[-`{-~]/g, "\\$&");

/** Shows an unfinished math block as the plain text it is so far. */
const writeAsText = (source: string, lines: Line[], first: number) => {
  const opening = lines[first]!;
  const [head, ...rest] = lines.slice(first);
  const shown = [
    head!.prefix + escape(head!.text.slice(head!.prefix.length)),
    ...rest.map(
      ({ text }) =>
        continuePrefix(opening) + escape(text.replace(/^(?:[ \t]*>)*\s*/, "")),
    ),
  ];

  return source.slice(0, opening.start) + shown.join("\n");
};

/** A list item holding nothing but the start of a task box. */
const EMPTY_TASK = /^\[[ xX]?\]?$/;

/** Repairs the words a Block ends in, from `line` on. */
const repairWords = (source: string, line: Line) => {
  const start = line.start + line.prefix.length;
  const rest = source.slice(start);
  const isEmptyTask = /[-+*.)]/.test(line.prefix) && EMPTY_TASK.test(rest);
  const words = isEmptyTask ? "" : repairInline(rest);

  // With no words left, the line's markers go too.
  return words === ""
    ? trimLineEnds(source.slice(0, line.start))
    : source.slice(0, start) + words;
};

/** A line's words, without the markers before them. */
const readWords = ({ text, prefix }: Line, at: number) =>
  at === 0 ? text.slice(prefix.length) : text.replace(/^[> \t]*/, "");

/** Hides a half-written table row, or else repairs the words. */
const repairText = (source: string, lines: Line[], first: number): string => {
  const words = lines.slice(first).map(readWords);
  const cut = findTableCut(words);

  if (!cut) {
    return repairWords(source, lines[first]!);
  }
  if (cut.kept === words.length) {
    return source;
  }
  const shown = trimLineEnds(source.slice(0, lines[first + cut.kept]!.start));

  // What comes before a table that hasn't started may need Repair itself.
  return cut.isTable ? shown : repairIncomplete(shown);
};

/**
 * Repair: closes or hides the half-written syntax at the end of a Block that is
 * still growing, so it can be shown without stray markers. It changes only what
 * is shown, so never store or copy the result.
 */
export const repairIncomplete = (source: string): string => {
  const text = source.trimEnd();
  const end = readBlockEnd(text);

  switch (end.type) {
    case "fence":
      // Closed here, half a formula would be drawn, or shown as broken.
      return isMathFence(end.lines[end.first]!, end.marker)
        ? writeAsText(text, end.lines, end.first)
        : closeFence(end.lines, end.first, end.marker);
    case "math":
      return writeAsText(text, end.lines, end.first);
    case "text":
      return repairText(text, end.lines, end.first);
    case "complete":
      return text;
  }
};
