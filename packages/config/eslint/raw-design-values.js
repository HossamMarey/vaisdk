import { defineConfig } from "eslint/config";

import { SHADCN_COPIES } from "./shadcn-copies.const.js";

/**
 * 3, 4, 6 or 8 digits. Not the `#` of a URL fragment or an HTML entity. A `_`
 * may come before or after: it's how a class in brackets writes a space.
 */
const HEX_COLOR =
  /(?<![a-z0-9&/])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![a-z0-9-])/i;

/** A link to a place on the same page, such as `#add`. */
const ANCHOR = /^#[\w-]+$/;

/** `rgb()`, `hsl()` and `oklch()`, matched at the opening parenthesis. */
const COLOR_FUNCTION = /(?<![a-z0-9])(?:rgba?|hsla?|oklch)\(/i;

/** A utility whose value is written in brackets, such as `p-[13px]`. */
const ARBITRARY_UTILITY = /^!?-?[a-z][a-z0-9-]*-\[.+\](?:\/\S+)?!?$/;

/** A whole declaration written in brackets, such as `[padding:13px]`. */
const ARBITRARY_PROPERTY =
  /^!?\[(?:--[\w-]+|-?[a-z][a-z-]*):[^:\]].*\](?:\/\S+)?!?$/;

/**
 * A utility with a value in brackets after the slash: `bg-primary/[0.15]`.
 * The value starts like a CSS one, so a route such as `api-keys/[id]` passes.
 */
const BRACKETED_MODIFIER =
  /^!?-?[a-z][a-z0-9]*-[\w.()-]+\/\[(?:\.?\d|--|[a-z-]+\().*\]!?$/;

/**
 * Variants that set a breakpoint in brackets: `max-[600px]`, `@[30rem]`,
 * `[@media(min-width:900px)]`.
 */
const BRACKETED_BREAKPOINTS = [
  /^(?:(?:not-)?@?(?:min|max)-|@)\[.+\](?:\/[\w-]+)?$/,
  /^\[@(?:media|container)\b.*(?:width|height)/,
];

/** Stands in for `${…}`, so a class or color split by one is still seen. */
const INTERPOLATION = "${}";

const COLOR_TOKEN = "a color Brand token, such as `bg-primary`";
const RADIUS_TOKEN = "a radius Brand token, such as `rounded-md`";
const TYPOGRAPHY_TOKEN = "a typography Brand token, such as `text-body-md`";
const SPACING_TOKEN = "a spacing Brand token, such as `p-md`";

/**
 * The Brand token that replaces an arbitrary value, by utility name
 * (`p-[…]`) or by CSS property (`[padding:…]`).
 */
const TOKENS_BY_NAME = [
  { utility: /^rounded-/, property: /radius$/, token: RADIUS_TOKEN },
  {
    utility: /^(?:text|font|leading|tracking)-/,
    property: /^(?:font|line-height$|letter-spacing$)/,
    token: TYPOGRAPHY_TOKEN,
  },
  {
    utility:
      /^(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy]|(?:(?:min|max)-)?[wh]|size)-/,
    property: /^(?:padding|margin|gap|(?:(?:min|max)-)?(?:width|height))/,
    token: SPACING_TOKEN,
  },
  {
    utility: /^(?:bg|fill|stroke)-/,
    property: /^(?:background(?:-color)?|fill|stroke)$|color$/,
    token: COLOR_TOKEN,
  },
];

/**
 * A class split into its variants and its utility:
 * `md:hover:p-md` → `["md", "hover"]` and `p-md`.
 * A `:` inside brackets is part of a value.
 * @param {string} className
 */
const splitClass = (className) => {
  const parts = [];
  let depth = 0;
  let start = 0;

  for (let index = 0; index < className.length; index += 1) {
    const character = className.charAt(index);
    if (character === "[" || character === "(") depth += 1;
    if (character === "]" || character === ")") depth -= 1;
    if (character === ":" && depth === 0) {
      parts.push(className.slice(start, index));
      start = index + 1;
    }
  }

  return { variants: parts, utility: className.slice(start) };
};

/** @param {string} variant */
const isBracketedBreakpoint = (variant) =>
  BRACKETED_BREAKPOINTS.some((pattern) => pattern.test(variant));

/** @param {string} text */
const findColor = (text) =>
  (HEX_COLOR.exec(text) ?? COLOR_FUNCTION.exec(text))?.[0];

/** @param {string} utility An arbitrary-value utility. */
const tokenFor = (utility) => {
  // `text-[…]` and friends can hold a color too, so the value decides first.
  if (findColor(utility)) return COLOR_TOKEN;

  const name = utility.replace(/^[!-]+/, "");
  const property = /^\[([a-z-]+):/.exec(name)?.[1];
  const match = TOKENS_BY_NAME.find((kind) =>
    property ? kind.property.test(property) : kind.utility.test(name),
  );

  return match?.token ?? "a Brand token";
};

/**
 * Whether `node` is where a link points: `href="…"` or `{ href: "…" }`.
 * @param {any} node A string or template literal. ESLint's types lack JSX.
 */
const isHref = (node) => {
  const parent =
    node.parent.type === "JSXExpressionContainer" ? node.parent : node;
  const holder = parent.parent;

  if (holder.type === "JSXAttribute") return holder.name.name === "href";

  return holder.type === "Property" && holder.key.name === "href";
};

/** @type {import("eslint").Rule.RuleModule} */
const noRawDesignValues = {
  meta: {
    type: "problem",
    docs: { description: "Apps take every design value from a Brand token." },
    schema: [
      {
        type: "object",
        properties: { allowsBracketedSizes: { type: "boolean" } },
        additionalProperties: false,
      },
    ],
    messages: {
      color: `Raw color \`{{value}}\`. Use ${COLOR_TOKEN} or \`var(--primary)\`. Colors are defined in DESIGN.md.`,
      arbitrary:
        "Arbitrary value `{{value}}`. Use {{token}}. If none fits, add one to DESIGN.md and run `pnpm brand:build`.",
      modifier:
        "Bracketed modifier `{{value}}`. Use a step of the scale, such as `bg-primary/15`.",
      breakpoint:
        "Bracketed breakpoint `{{value}}`. Use a named breakpoint, such as `max-md:`.",
    },
  },
  create(context) {
    const allowsBracketedSizes = context.options[0]?.allowsBracketedSizes;

    /**
     * @param {import("eslint").Rule.Node} node
     * @param {string} text
     */
    const check = (node, text) => {
      // `#add` reads as a hex color, but an href never holds one.
      const color = ANCHOR.test(text) && isHref(node) ? null : findColor(text);
      if (color) {
        context.report({ node, messageId: "color", data: { value: color } });
      }

      // A color in brackets has been reported above.
      if (allowsBracketedSizes) return;

      // Tailwind builds a class from any string, so every string is checked.
      for (const className of text.split(/\s+/)) {
        const { variants, utility } = splitClass(className);
        if (variants.some(isBracketedBreakpoint)) {
          context.report({
            node,
            messageId: "breakpoint",
            data: { value: className },
          });
        }
        if (
          ARBITRARY_UTILITY.test(utility) ||
          ARBITRARY_PROPERTY.test(utility)
        ) {
          context.report({
            node,
            messageId: "arbitrary",
            data: { value: className, token: tokenFor(utility) },
          });
        } else if (BRACKETED_MODIFIER.test(utility)) {
          context.report({
            node,
            messageId: "modifier",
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
export default defineConfig(
  {
    files: ["apps/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    plugins: { sahm: { rules: { "no-raw-design-values": noRawDesignValues } } },
    rules: { "sahm/no-raw-design-values": "error" },
  },
  {
    // shadcn sizes some things in brackets. Colors are still Brand tokens.
    files: [SHADCN_COPIES],
    rules: {
      "sahm/no-raw-design-values": ["error", { allowsBracketedSizes: true }],
    },
  },
);
