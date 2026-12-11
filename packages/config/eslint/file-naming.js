import checkFile from "eslint-plugin-check-file";
import { defineConfig } from "eslint/config";

import { SHADCN_COPIES } from "./shadcn-copies.const.js";

const KEBAB = "+([a-z0-9])*(-+([a-z0-9]))";

/** kebab-case, with dotted suffixes allowed: `chat-stream.service.test`. */
const KEBAB_FILE_NAME = "+([a-z0-9])*([.-]+([a-z0-9]))";

/**
 * Where the folder rules apply: shared code and Modules, never `app/`,
 * so Next.js reserved files such as `page.tsx` are left alone.
 */
const FEATURE_CODE =
  "{apps/*/common,apps/*/modules,apps/*/src/common,apps/*/src/modules,packages/*/src}";

/** @param {string} pattern A file name without its extension, optionally a test. */
const orItsTest = (pattern) => `${pattern}?(.test)`;

/** What a file inside each kind of folder must be called. */
const FOLDER_FILE_NAMES = {
  [`${FEATURE_CODE}/**/hooks/**/*`]: orItsTest(`use-${KEBAB}`),
  [`${FEATURE_CODE}/**/queries/**/*`]: orItsTest(
    `@(use-${KEBAB}-@(query|mutation)|${KEBAB}-keys)`,
  ),
  [`${FEATURE_CODE}/**/services/**/*`]: orItsTest(
    `${KEBAB}.@(service|interface|schema)`,
  ),
  [`${FEATURE_CODE}/**/store/**/*`]: orItsTest(
    `${KEBAB}-@(store|provider|context)`,
  ),
  [`${FEATURE_CODE}/**/providers/**/*`]: orItsTest(
    `${KEBAB}-@(provider|context)`,
  ),
  [`${FEATURE_CODE}/**/types/**/*`]: orItsTest(
    `${KEBAB}.@(types|interface|enum|d)`,
  ),
  [`${FEATURE_CODE}/**/constants/**/*`]: orItsTest(`${KEBAB}.@(const|enum)`),
  [`${FEATURE_CODE}/**/schemas/**/*`]: orItsTest(`${KEBAB}.schema`),
  [`${FEATURE_CODE}/**/utils/**/*`]: orItsTest(`${KEBAB}.util`),
  // App-level folders that sit next to `common/` and `modules/`.
  "{apps/*,apps/*/src}/services/**/*": orItsTest(
    `${KEBAB}.@(service|interface|schema)`,
  ),
  "{apps/*,apps/*/src}/config/**/*": orItsTest(`${KEBAB}.@(config|const)`),
  "{apps/*,apps/*/src}/lib/**/*": orItsTest(`${KEBAB}.lib`),
};

/** Near-misses of a suffix, caught in any folder: found name → expected name. */
const MISSPELLED_SUFFIXES = {
  "**/*{-,.}services.ts": "*.service.ts",
  "**/*-service.ts": "*.service.ts",
  "**/*.hook?(s).{ts,tsx}": "use-*.ts",
  "**/*.store?(s).ts": "*-store.ts",
  "**/*{-schema,-schemas,.schemas}.ts": "*.schema.ts",
  "**/*.type.ts": "*.types.ts",
  "**/*.interfaces.ts": "*.interface.ts",
  "**/*.{constant,constants,consts}.ts": "*.const.ts",
  "**/*.enums.ts": "*.enum.ts",
  "**/*.utils.ts": "*.util.ts",
  "**/*.spec.{ts,tsx}": "*.test.ts",
};

/** File and folder names (plan.md section 3.3). */
export default defineConfig(
  {
    plugins: { "check-file": checkFile },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        { "**/*": KEBAB_FILE_NAME, ...FOLDER_FILE_NAMES },
      ],
      "check-file/filename-blocklist": ["error", MISSPELLED_SUFFIXES],
      "check-file/folder-naming-convention": ["error", { "**/": "KEBAB_CASE" }],
    },
  },
  {
    // Route folders may use Next.js syntax: `[id]`, `(group)`, `@slot`, `_private`.
    files: ["apps/*/app/**"],
    rules: {
      "check-file/folder-naming-convention": [
        "error",
        { "apps/*/app/**/": "NEXT_JS_APP_ROUTER_CASE" },
      ],
    },
  },
  {
    files: [SHADCN_COPIES],
    rules: {
      "check-file/filename-naming-convention": "off",
      "check-file/filename-blocklist": "off",
    },
  },
);
