import { defineConfig } from "eslint/config";

/** Stands in for `${…}`, so a class split by one is still seen. */
const INTERPOLATION = "${}";

/**
 * Physical corner → logical corner.
 * @type {Record<string, string>}
 */
const CORNERS = { tl: "ss", tr: "se", bl: "es", br: "ee" };

/**
 * Physical side → logical side.
 * @type {Record<string, string>}
 */
const SIDES = { l: "s", r: "e", left: "start", right: "end" };

/** @param {string} [side] */
const logicalSide = (side = "") => SIDES[side] ?? side;

/** @param {string} [corner] */
const logicalCorner = (corner = "") => CORNERS[corner] ?? corner;

/**
 * Each physical utility and the logical one that replaces it. `pattern` finds
 * the physical part at the start of the utility; `logical` writes its
 * replacement from the match.
 * @type {{ pattern: RegExp, logical: (match: RegExpExecArray) => string }[]}
 */
const PHYSICAL = [
  // `ml-2`, `pr-4`: a side, then a value.
  {
    pattern: /^([mp])([lr])(?=-)/,
    logical: ([, kind, side]) => `${kind}${logicalSide(side)}`,
  },
  {
    pattern: /^(left|right)(?=-)/,
    logical: ([, side]) => logicalSide(side),
  },
  {
    pattern: /^text-(left|right)$/,
    logical: ([, side]) => `text-${logicalSide(side)}`,
  },
  // `border-l`, `border-l-2`, but not `border-lime-500`.
  {
    pattern: /^border-([lr])(?=-|$)/,
    logical: ([, side]) => `border-${logicalSide(side)}`,
  },
  // `rounded-l-md`, `rounded-tl`, but not `rounded-lg`.
  {
    pattern: /^rounded-(l|r)(?=-|$)/,
    logical: ([, side]) => `rounded-${logicalSide(side)}`,
  },
  {
    pattern: /^rounded-(tl|tr|bl|br)(?=-|$)/,
    logical: ([, corner]) => `rounded-${logicalCorner(corner)}`,
  },
  {
    pattern: /^scroll-([mp])([lr])(?=-)/,
    logical: ([, kind, side]) => `scroll-${kind}${logicalSide(side)}`,
  },
  {
    pattern: /^(float|clear)-(left|right)$/,
    logical: ([, property, side]) => `${property}-${logicalSide(side)}`,
  },
];

/**
 * A class split into its variants and its utility:
 * `md:hover:-ml-2` → `md:hover:` and `-ml-2`. A `:` inside brackets is part of
 * a value.
 * @param {string} className
 */
const splitClass = (className) => {
  let depth = 0;
  let start = 0;

  for (let index = 0; index < className.length; index += 1) {
    const character = className.charAt(index);
    if (character === "[" || character === "(") depth += 1;
    if (character === "]" || character === ")") depth -= 1;
    if (character === ":" && depth === 0) start = index + 1;
  }

  return {
    variants: className.slice(0, start),
    utility: className.slice(start),
  };
};

/**
 * The logical class that replaces `className`, or `undefined` when it is not
 * a physical one: `md:-ml-2` → `md:-ms-2`.
 * @param {string} className
 */
const logicalFor = (className) => {
  const { variants, utility } = splitClass(className);
  // `!` makes a class important, and `-` makes it negative.
  const [, before = "", name = "", after = ""] =
    /^([!-]*)(.*?)(!?)$/.exec(utility) ?? [];

  for (const { pattern, logical } of PHYSICAL) {
    const match = pattern.exec(name);
    if (match) {
      const replaced = logical(match) + name.slice(match[0].length);
      return `${variants}${before}${replaced}${after}`;
    }
  }

  return undefined;
};

/** @type {import("eslint").Rule.RuleModule} */
const logicalClasses = {
  meta: {
    type: "problem",
    docs: { description: "The web app lays out with logical classes." },
    schema: [],
    messages: {
      physical:
        "Physical class `{{value}}` breaks the layout in Arabic. Use the logical `{{logical}}`. If it really must stay physical (an LTR island), disable this rule on that line and say why.",
    },
  },
  create(context) {
    /**
     * @param {import("eslint").Rule.Node} node
     * @param {string} text
     */
    const check = (node, text) => {
      // Tailwind builds a class from any string, so every string is checked.
      for (const value of text.split(/\s+/)) {
        const logical = logicalFor(value);
        if (logical) {
          context.report({
            node,
            messageId: "physical",
            data: { value, logical },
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

/**
 * Logical layout (Phase 5): the web app says start and end, never left and
 * right, so Arabic mirrors without a second set of classes. Tests skip it.
 */
export default defineConfig({
  files: ["apps/web/**/*.{jsx,tsx,js,mjs,ts,mts}"],
  ignores: ["**/*.{test,e2e}.{ts,tsx}", "apps/web/vitest.setup.ts"],
  plugins: { rtl: { rules: { "logical-classes": logicalClasses } } },
  rules: { "rtl/logical-classes": "error" },
});
