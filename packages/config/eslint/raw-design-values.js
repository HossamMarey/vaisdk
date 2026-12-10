import { defineConfig } from "eslint/config";

/** 3, 4, 6 or 8 digits. Not the `#` of a URL fragment or an HTML entity. */
const HEX_COLOR =
  /(?<![\w&/])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/i;

/** `rgb()`, `hsl()` and `oklch()`, matched at the opening parenthesis. */
const COLOR_FUNCTION = /\b(?:rgba?|hsla?|oklch)\(/i;

/** Stands in for `${…}`, so a class or color split by one is still seen. */
const INTERPOLATION = "${}";

/** @type {import("eslint").Rule.RuleModule} */
const noRawDesignValues = {
  meta: {
    type: "problem",
    docs: { description: "Apps take every design value from a Brand token." },
    schema: [],
    messages: {
      color: "Raw color `{{value}}`.",
    },
  },
  create(context) {
    /**
     * @param {import("eslint").Rule.Node} node
     * @param {string} text
     */
    const check = (node, text) => {
      const color = HEX_COLOR.exec(text) ?? COLOR_FUNCTION.exec(text);
      if (color) {
        context.report({ node, messageId: "color", data: { value: color[0] } });
      }
    };

    return {
      Literal(node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateLiteral(node) {
        const parts = node.quasis.map((quasi) => quasi.value.raw);
        check(node, parts.join(INTERPOLATION));
      },
    };
  },
};

/** No raw design values in apps: the brand changes only in DESIGN.md (ADR 0006). */
export default defineConfig({
  files: ["apps/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
  plugins: { sahm: { rules: { "no-raw-design-values": noRawDesignValues } } },
  rules: { "sahm/no-raw-design-values": "error" },
});
