import { fileURLToPath, URL } from "node:url";

import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    // A whole Answer streaming through the chat screen takes jsdom a few
    // seconds once it holds formulas, and longer beside other test files.
    testTimeout: 15_000,
    setupFiles: ["./vitest.setup.ts"],
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      // It throws outside a React Server Components build, which tests aren't.
      "server-only": fileURLToPath(
        new URL("./node_modules/server-only/empty.js", import.meta.url),
      ),
    },
  },
});
