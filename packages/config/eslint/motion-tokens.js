import { defineConfig } from "eslint/config";

import { splitClass } from "./split-class.js";

/** Stands in for `${…}`, so a class split by one is still seen. */
const INTERPOLATION = "${}";

/** A time other than zero, such as `200ms` or `.2s`, also between `_`. */
const TIME =
  /(?<![a-z0-9.])(?:\d*[1-9]\d*(?:\.\d+)?|\d*\.\d*[1-9]\d*)m?s(?![a-z0-9-])/i;

/** A curve with numbers written in it, not one built from a token's points. */
const CUBIC_BEZIER = /cubic-bezier\(\s*[-.\d]/i;

/** `ease`, `ease-in`…, but not the `ease-enter` in `var(--ease-enter)`. */
const EASING_KEYWORD = /(?<![a-z0-9-])ease(?:-in|-out|-in-out)?(?![a-z0-9-])/i;

/** `duration-150` and friends. Zero is no motion, so it passes. */
const DURATION_UTILITY =
  /^(?:duration|delay|animation-duration|animation-delay)-(?:\d*[1-9]\d*(?:\.\d+)?|\d*\.\d*[1-9]\d*|\[.*)$/;

/** Tailwind's own curves. `ease-linear` is a constant rate, which is fine. */
const EASING_UTILITY = /^ease-(?:in|out|in-out|\[.*)$/;

/** A transition or animation written out in brackets. */
const BRACKETED_MOTION =
  /^(?:\[(?:transition|animation)[a-z-]*:.*\]|(?:transition|animate)-\[.*\])$/;

/** @param {string} className */
const rawClassKind = (className) => {
  const utility = splitClass(className).utility.replace(/^[!-]+|!$/g, "");

  if (DURATION_UTILITY.test(utility)) return "duration";
  if (EASING_UTILITY.test(utility)) return "easing";
  if (!BRACKETED_MOTION.test(utility)) return undefined;
  if (TIME.test(utility)) return "duration";

  return EASING_KEYWORD.test(utility) || CUBIC_BEZIER.test(utility)
    ? "easing"
    : undefined;
};

/** @param {string} text A string that is raw motion wherever it is. */
const isReportedString = (text) =>
  CUBIC_BEZIER.test(text) || text.split(/\s+/).some(rawClassKind);

/** Object keys of a `motion` transition, and the kind of value each takes. */
const OPTION_KEYS = {
  duration: "duration",
  delay: "duration",
  repeatDelay: "duration",
  staggerChildren: "duration",
  delayChildren: "duration",
  visualDuration: "duration",
  ease: "easing",
  easing: "easing",
  stiffness: "spring",
  damping: "spring",
  mass: "spring",
  bounce: "spring",
};

/** CSS properties, as a style object, `element.style` or a chart takes them. */
const STYLE_KEYS = {
  transition: "shorthand",
  animation: "shorthand",
  transitionDuration: "duration",
  transitionDelay: "duration",
  animationDuration: "duration",
  animationDelay: "duration",
  animationBegin: "duration",
  transitionTimingFunction: "easing",
  animationTimingFunction: "easing",
  animationEasing: "easing",
};

/** JSX props that set an animation, as Recharts has them. */
const JSX_PROPS = ["animationDuration", "animationBegin", "animationEasing"];

/**
 * The kind of raw value a string is, for a place that takes `expected`.
 * @param {string} text
 * @param {string} expected
 */
const rawStringKind = (text, expected) => {
  if (expected === "shorthand") {
    if (TIME.test(text)) return "duration";
    return EASING_KEYWORD.test(text) ? "easing" : undefined;
  }
  if (expected === "duration") return TIME.test(text) ? "duration" : undefined;
  if (expected === "easing") {
    return text === "linear" || text === "none" || text.includes("var(--")
      ? undefined
      : "easing";
  }

  return undefined;
};

/**
 * @type {import("eslint").Rule.RuleModule}
 */
const tokensOnly = {
  meta: {
    type: "problem",
    docs: { description: "Apps take every motion value from a Motion token." },
    schema: [],
    messages: {
      duration:
        "Raw duration `{{value}}`. Use a Motion token: `duration-micro`, `duration-enter`, `duration-hero`, `duration-loop` or `delay-stagger`, or `motionTokens.durations` from `@sahm/brand/motion`. Tokens are defined in DESIGN.md.",
      easing:
        "Raw easing `{{value}}`. Use a Motion token: `ease-standard`, `ease-enter` or `ease-exit`, or `motionTokens.easings` from `@sahm/brand/motion` (`linear` is fine for a loop). Tokens are defined in DESIGN.md.",
      spring:
        "Raw spring value `{{value}}`. Use a Motion token: one of `motionTokens.springs` from `@sahm/brand/motion`, taken whole. Tokens are defined in DESIGN.md.",
    },
  },
  create(context) {
    const { sourceCode } = context;

    /**
     * @param {any} node
     * @param {string} kind
     * @param {string} [value]
     */
    const report = (node, kind, value = sourceCode.getText(node)) => {
      context.report({ node, messageId: kind, data: { value } });
    };

    /**
     * What a `const` was given, so naming a raw value doesn't hide it.
     * @param {any} node
     */
    const resolve = (node) => {
      if (node.type !== "Identifier") return node;

      /** @type {import("eslint").Scope.Scope | null} */
      let scope = sourceCode.getScope(node);
      while (scope && !scope.set.has(node.name)) scope = scope.upper;
      /** @type {any} */
      const definition = scope?.set.get(node.name)?.defs[0];

      return definition?.parent?.kind === "const" &&
        definition.node.id.type === "Identifier"
        ? definition.node.init
        : node;
    };

    /**
     * The kind of raw value `node` is, for a place that takes `expected`, or
     * `undefined` when it comes from a token or can't be told.
     * @param {any} node
     * @param {string} expected
     * @returns {string | undefined}
     */
    const rawKind = (node, expected) => {
      const value = resolve(node);
      if (!value) return undefined;

      switch (value.type) {
        case "Literal":
          if (typeof value.value === "string") {
            return rawStringKind(value.value, expected);
          }
          // Zero is no motion.
          return typeof value.value === "number" &&
            value.value !== 0 &&
            expected !== "shorthand"
            ? expected
            : undefined;
        case "UnaryExpression":
          return rawKind(value.argument, expected);
        case "ConditionalExpression":
          return (
            rawKind(value.consequent, expected) ??
            rawKind(value.alternate, expected)
          );
        case "LogicalExpression":
          return (
            rawKind(value.left, expected) ?? rawKind(value.right, expected)
          );
        case "BinaryExpression": {
          // `index * 0.1` is a raw stagger; `stagger * index` is a token.
          const sides = [value.left, value.right];
          const hasToken = sides.some(
            (side) => side.type === "MemberExpression",
          );
          return hasToken
            ? undefined
            : sides.map((side) => rawKind(side, expected)).find(Boolean);
        }
        case "ArrayExpression":
          return value.elements
            .map(
              (/** @type {any} */ element) =>
                element && rawKind(element, expected),
            )
            .find(Boolean);
        default:
          return undefined;
      }
    };

    /**
     * @param {any} node Where to report.
     * @param {any} value
     * @param {string | undefined} expected
     */
    const checkValue = (node, value, expected) => {
      if (!expected) return;

      // A string that `checkString` reports is not reported twice.
      const written = value.type === "Literal" ? value.value : undefined;
      if (typeof written === "string" && isReportedString(written)) return;

      const kind = rawKind(value, expected);
      if (kind) report(node, kind);
    };

    /**
     * Tailwind builds a class from any string, so every string is checked.
     * @param {any} node
     * @param {string} text
     */
    const checkString = (node, text) => {
      let hasRawClass = false;

      for (const className of text.split(/\s+/)) {
        const kind = rawClassKind(className);
        if (kind) {
          report(node, kind, className);
          hasRawClass = true;
        }
      }

      if (!hasRawClass && CUBIC_BEZIER.test(text)) {
        report(node, "easing", text);
      }
    };

    /** @param {any} node An object key or a member property. */
    const keyName = (node) =>
      node.type === "Identifier" ? node.name : String(node.value);

    return {
      Literal(node) {
        if (typeof node.value === "string") checkString(node, node.value);
      },
      TemplateLiteral(node) {
        const parts = node.quasis.map((quasi) => quasi.value.raw);
        checkString(node, parts.join(INTERPOLATION));
      },
      "ObjectExpression > Property"(/** @type {any} */ node) {
        if (node.computed) return;

        const name = keyName(node.key);
        checkValue(
          node,
          node.value,
          Object.hasOwn(OPTION_KEYS, name)
            ? OPTION_KEYS[/** @type {keyof typeof OPTION_KEYS} */ (name)]
            : Object.hasOwn(STYLE_KEYS, name)
              ? STYLE_KEYS[/** @type {keyof typeof STYLE_KEYS} */ (name)]
              : undefined,
        );
      },
      AssignmentExpression(node) {
        const { left, right } = node;
        if (left.type !== "MemberExpression" || left.computed) return;

        const name = keyName(left.property);
        if (Object.hasOwn(STYLE_KEYS, name)) {
          checkValue(
            node,
            right,
            STYLE_KEYS[/** @type {keyof typeof STYLE_KEYS} */ (name)],
          );
        }
      },
      CallExpression(node) {
        const { callee, arguments: args } = node;
        if (callee.type !== "Identifier") return;

        // `motion`'s helpers, which take the values as arguments.
        if (callee.name === "stagger" && args[0]) {
          checkValue(node, args[0], "duration");
        }
        if (
          callee.name === "cubicBezier" &&
          args.some((argument) => argument.type === "Literal")
        ) {
          report(node, "easing");
        }
      },
      JSXAttribute(/** @type {any} */ node) {
        const name = String(node.name.name);
        if (!JSX_PROPS.includes(name) || !node.value) return;

        const value =
          node.value.type === "JSXExpressionContainer"
            ? node.value.expression
            : node.value;
        checkValue(
          node,
          value,
          STYLE_KEYS[/** @type {keyof typeof STYLE_KEYS} */ (name)],
        );
      },
    };
  },
};

/**
 * Motion values come from the Brand's Motion tokens (ADR 0011), as colors come
 * from its color tokens. Tests skip it.
 */
export default defineConfig({
  files: ["apps/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
  ignores: ["**/*.{test,e2e}.{ts,tsx}", "apps/web/vitest.setup.ts"],
  plugins: { motion: { rules: { "tokens-only": tokensOnly } } },
  rules: { "motion/tokens-only": "error" },
});
