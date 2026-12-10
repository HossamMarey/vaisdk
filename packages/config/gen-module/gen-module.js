/**
 * `pnpm gen:module <name> [--target-dir <dir>]`: starts a new Module in the
 * shape of plan.md section 3.2, in `apps/web/modules/` unless told otherwise.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";
import { parseArgs } from "node:util";

const MODULE_FOLDERS = [
  "components",
  "constants",
  "hooks",
  "queries",
  "services",
  "store",
  "types",
];

const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const WEB_MODULES = fileURLToPath(
  new URL("../../../apps/web/modules", import.meta.url),
);

/** Stops before anything is written. */
const refuse = (/** @type {string} */ reason) => {
  process.stderr.write(`${reason}\n`);
  process.exit(1);
};

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { "target-dir": { type: "string", default: WEB_MODULES } },
});
const [name = ""] = positionals;

if (positionals.length !== 1) {
  refuse("Usage: pnpm gen:module <name> [--target-dir <dir>]");
}
if (!KEBAB_CASE.test(name)) {
  refuse(`"${name}" is not kebab-case. Name the Module like "ai-settings".`);
}

const moduleDir = path.resolve(values["target-dir"], name);

if (existsSync(moduleDir)) {
  refuse(`The "${name}" Module already exists at ${moduleDir}`);
}

for (const folder of MODULE_FOLDERS) {
  mkdirSync(path.join(moduleDir, folder), { recursive: true });
  // Git doesn't keep empty folders.
  writeFileSync(path.join(moduleDir, folder, ".gitkeep"), "");
}

writeFileSync(
  path.join(moduleDir, "index.ts"),
  `// The Public API of the \`${name}\` Module: other code imports only from here.
export {};
`,
);

process.stdout.write(`Created the ${name} Module in ${moduleDir}\n`);
