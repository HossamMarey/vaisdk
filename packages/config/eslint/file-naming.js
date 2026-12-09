import checkFile from "eslint-plugin-check-file";
import { defineConfig } from "eslint/config";

/** kebab-case, with dotted suffixes allowed: `chat-stream.service.test`. */
const KEBAB_FILE_NAME = "+([a-z0-9])*([.-]+([a-z0-9]))";

/** File and folder names (plan.md section 3.3). */
export default defineConfig(
  {
    plugins: { "check-file": checkFile },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        { "**/*": KEBAB_FILE_NAME },
      ],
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
);
