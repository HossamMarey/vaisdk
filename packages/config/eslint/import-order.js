import importX from "eslint-plugin-import-x";
import { defineConfig } from "eslint/config";

/**
 * Node built-ins → external → `@sahm/*` → `@/` → relative (plan.md section 3.4).
 * The plugin is `import-x`, registered as `import`.
 */
export default defineConfig({
  plugins: { import: importX },
  rules: {
    "import/order": [
      "error",
      {
        groups: [
          "builtin",
          "external",
          "internal",
          ["parent", "sibling", "index"],
        ],
        pathGroups: [
          { pattern: "@sahm/**", group: "internal", position: "before" },
          { pattern: "@/**", group: "internal", position: "after" },
        ],
        // `@sahm/*` can resolve as external, which would skip its path group.
        pathGroupsExcludedImportTypes: ["builtin"],
        "newlines-between": "always",
      },
    ],
  },
});
