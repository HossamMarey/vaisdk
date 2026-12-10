import { fileURLToPath, URL } from "node:url";

import { defineProject } from "vitest/config";

export default defineProject({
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
