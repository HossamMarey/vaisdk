import { defineConfig } from "eslint/config";

import { SHADCN_COPIES } from "./shadcn-copies.const.js";

/** The shared UI folder as an import path. */
const UI_FOLDER = "@/common/components/ui";

/** What to use instead of each plain element (ADR 0009). */
const COMPONENTS = new Map([
  ["button", `\`Button\` from \`${UI_FOLDER}/button\``],
  [
    "input",
    `\`Input\` from \`${UI_FOLDER}/input\` (inside an \`InputGroup\` when it needs an icon or a button)`,
  ],
  ["textarea", `\`Textarea\` from \`${UI_FOLDER}/textarea\``],
  [
    "select",
    `\`NativeSelect\` from \`${UI_FOLDER}/native-select\` (or \`DropdownMenu\` for a custom menu)`,
  ],
  [
    "label",
    `\`Label\` from \`${UI_FOLDER}/label\` (or \`FieldLabel\` from \`${UI_FOLDER}/field\`)`,
  ],
  ["table", `\`Table\` from \`${UI_FOLDER}/table\``],
]);

/** `radix-ui`, or one of the `@radix-ui/*` packages. */
const RADIX = /^(?:radix-ui|@radix-ui\/.+)$/;

/** @type {import("eslint").Rule.RuleModule} */
const shadcnOnly = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      element:
        "Don't build a plain <{{tag}}>: use {{component}}. Add it with `pnpm dlx shadcn@latest add <name>` from `apps/web` if it is missing.",
      radix: `Don't import \`{{source}}\` here: Radix lives in the shared UI folder. Use the shadcn component from \`${UI_FOLDER}\`, or add it with \`pnpm dlx shadcn@latest add <name>\` from \`apps/web\`.`,
    },
  },
  create(context) {
    /** @param {any} node An import, or a re-export; its `source` may be absent. */
    const visitImport = ({ source }) => {
      if (typeof source?.value === "string" && RADIX.test(source.value)) {
        context.report({
          node: source,
          messageId: "radix",
          data: { source: source.value },
        });
      }
    };

    return {
      /** @param {any} node A JSX opening tag. */
      JSXOpeningElement(node) {
        const { name } = node;
        const component =
          name.type === "JSXIdentifier" ? COMPONENTS.get(name.name) : undefined;

        if (component) {
          context.report({
            node,
            messageId: "element",
            data: { tag: name.name, component },
          });
        }
      },
      ImportDeclaration: visitImport,
      ExportNamedDeclaration: visitImport,
      ExportAllDeclaration: visitImport,
      ImportExpression: visitImport,
    };
  },
};

/**
 * shadcn first (ADR 0009): the web app builds controls from the shared UI
 * folder. Only that folder, where shadcn's files live, and tests may use the
 * plain elements and Radix.
 */
export default defineConfig({
  files: ["apps/web/**/*.{jsx,tsx,js,mjs,ts,mts}"],
  ignores: [
    SHADCN_COPIES,
    "**/*.{test,e2e}.{ts,tsx}",
    "apps/web/vitest.setup.ts",
  ],
  plugins: { ui: { rules: { "shadcn-only": shadcnOnly } } },
  rules: { "ui/shadcn-only": "error" },
});
