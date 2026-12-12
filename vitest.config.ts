import { existsSync, globSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname } from "node:path";

import { defineConfig } from "vitest/config";

/** Vitest's own default is every thread but one (DECISIONS.md). */
const MAX_WORKERS = Math.max(1, Math.min(4, availableParallelism() - 1));

/** Each workspace under `apps/` and `packages/`, with its own config if any. */
const projects = globSync("{apps,packages}/*/package.json").map((manifest) => {
  const root = dirname(manifest).replaceAll("\\", "/");
  const config = `./${root}/vitest.config.ts`;

  const { name } = JSON.parse(readFileSync(manifest, "utf8")) as {
    name: string;
  };

  return {
    extends: existsSync(config) ? config : false,
    // Set on each: a project doesn't take the root's.
    test: { name, root: `./${root}`, maxWorkers: MAX_WORKERS },
  };
});

export default defineConfig({ test: { projects } });
