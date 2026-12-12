import { defineConfig } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";

// The plugin's rule types are a step behind ESLint's own `Plugin` type.
const plugin = /** @type {import("eslint").ESLint.Plugin} */ (
  /** @type {unknown} */ (reactHooks)
);

/**
 * React's hooks rules, for the apps and packages. Only the two classic ones:
 * the plugin's React Compiler rules are for code the compiler builds.
 */
export default defineConfig({
  files: ["{apps,packages}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
  // In a browser test, `use` is Playwright's way to hand over a fixture.
  ignores: ["apps/*/e2e/**"],
  plugins: { "react-hooks": plugin },
  rules: {
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "error",
  },
});
