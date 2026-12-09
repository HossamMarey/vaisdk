import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    // Loading ESLint and its plugins cold can take longer than the 5s default.
    testTimeout: 30_000,
  },
});
