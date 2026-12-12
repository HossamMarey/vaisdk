import { availableParallelism } from "node:os";

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: ["apps/*", "packages/*"],
    // Vitest takes every thread but one, so a few worktrees testing at once
    // starve each other into timeouts (DECISIONS.md).
    maxWorkers: Math.max(1, Math.min(4, availableParallelism() - 1)),
  },
});
