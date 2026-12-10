import { defineConfig } from "eslint/config";

/** 3, 4, 6 or 8 digits. Not the `#` of a URL fragment or an HTML entity. */
const HEX_COLOR =
  /(?<![\w&/])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/i;

/** `rgb()`, `hsl()` and `oklch()`, matched at the opening parenthesis. */
const COLOR_FUNCTION = /\b(?:rgba?|hsla?|oklch)\(/i;

/** A utility whose value is written in brackets, such as `p-[13px]`. */
const ARBITRARY_UTILITY = /^!?-?[a-z][a-z0-9-]*-\[.+\](?:\/\S+)?!?$/;

/** Stands in for `${…}`, so a class or color split by one is still seen. */
const INTERPOLATION = "${}";

/**
 * A class without its variants: `md:hover:p-md` → `p-md`.
 * A `:` inside brackets is part of a value.
 * @param {string} className
 */
const utilityOf = (className) => {
  let depth = 0;
  let start = 0;

  for (let index = 0; index < className.length; index += 1) {
    const character = className.charAt(index);
    if (character === "[" || character === "(") depth += 1;
    if (character === "]" || character === ")") depth -= 1;
    if (character === ":" && depth === 0) start = index + 1;
  }

  return className.slice(start);
};

/** @type {import("eslint").Rule.RuleModule} */
const noRawDesignValues = {
  meta: {
    type: "problem",
    docs: { description: "Apps take every design value from a Brand token." },
    schema: [],
    messages: {
      color: "Raw color `{{value}}`.",
      arbitrary: "Arbitrary value `{{value}}`.",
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

      // Tailwind builds a class from any string, so every string is checked.
      for (const className of text.split(/\s+/)) {
        if (ARBITRARY_UTILITY.test(utilityOf(className))) {
          context.report({
            node,
            messageId: "arbitrary",
            data: { value: className },
          });
        }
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
