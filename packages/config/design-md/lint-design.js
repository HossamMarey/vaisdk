/**
 * CI gate for the brand file: `node lint-design.js <DESIGN.md>`.
 * Exits non-zero when design.md reports a lint error, or can't read any tokens.
 */
import process from "node:process";

import { runDesignMd } from "./run-design-md.js";

const [file = "DESIGN.md"] = process.argv.slice(2);
const { status, stdout, stderr } = runDesignMd(["lint", file]);

process.stdout.write(stdout);
process.stderr.write(stderr);
process.exitCode = status ?? 1;

// design.md reports unreadable YAML as a warning and exits 0. It adds a
// `token-summary` finding only when it did read tokens.
if (status === 0 && !stdout.includes('"token-summary"')) {
  process.stderr.write(`No Brand tokens could be read from ${file}.\n`);
  process.exitCode = 1;
}
