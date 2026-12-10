/**
 * `node diff-summary.js <before> <after>`: prints the Brand token changes
 * between two DESIGN.md files as Markdown, for a CI job summary.
 */
import process from "node:process";

import { runDesignMd } from "./run-design-md.js";

/** @typedef {Record<"added" | "removed" | "modified", string[]>} GroupDiff */

/** @param {Record<string, GroupDiff>} tokens */
const formatSummary = (tokens) => {
  const rows = Object.entries(tokens).flatMap(([group, changes]) =>
    Object.entries(changes)
      .flatMap(([change, names]) => names.map((name) => ({ name, change })))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(({ name, change }) => `| ${group} | \`${name}\` | ${change} |`),
  );

  const body = rows.length
    ? ["| Group | Token | Change |", "| --- | --- | --- |", ...rows].join("\n")
    : "No token changes.";

  return `## Brand token changes\n\n${body}\n`;
};

const { status, stdout, stderr } = runDesignMd([
  "diff",
  ...process.argv.slice(2),
]);

// Exit code 1 means "the new file has more findings" and still comes with a
// report, so only an empty report is a failure here.
if (stdout) {
  process.stdout.write(formatSummary(JSON.parse(stdout).tokens));
} else {
  process.stderr.write(stderr);
  process.exitCode = status || 1;
}
