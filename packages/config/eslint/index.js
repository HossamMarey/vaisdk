import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier/flat";
import tseslint from "typescript-eslint";

import fileNaming from "./file-naming.js";
import identifierNaming from "./identifier-naming.js";
import importOrder from "./import-order.js";
import logicalClasses from "./logical-classes.js";
import moduleBoundaries from "./module-boundaries.js";
import motionTokens from "./motion-tokens.js";
import rawDesignValues from "./raw-design-values.js";
import reactHooks from "./react-hooks.js";
import shadcnOnly from "./shadcn-only.js";

/** The shared flat config every workspace is linted with. */
export default defineConfig(
  globalIgnores([
    // Generated output.
    "**/dist/",
    "**/.next/",
    "**/next-env.d.ts",
    "**/playwright-report/",
    "**/test-results/",
    // Vendored agent skills and tool caches.
    ".agents/",
    ".claude/",
    "graft/",
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  fileNaming,
  identifierNaming,
  importOrder,
  rawDesignValues,
  moduleBoundaries,
  logicalClasses,
  motionTokens,
  shadcnOnly,
  reactHooks,
  prettier,
);
