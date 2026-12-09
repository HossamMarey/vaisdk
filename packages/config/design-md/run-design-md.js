import { spawnSync } from "node:child_process";
import process from "node:process";
import { fileURLToPath } from "node:url";

// The package's main export is its CLI. Running it through Node avoids the
// `design.md` bin shim, which Windows mistakes for a Markdown file.
const CLI = fileURLToPath(import.meta.resolve("@google/design.md"));

/**
 * Runs the pinned design.md CLI.
 *
 * @param {string[]} args
 */
export const runDesignMd = (args) =>
  spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
