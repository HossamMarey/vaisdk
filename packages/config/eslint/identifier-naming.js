import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

import { SHADCN_COPIES } from "./shadcn-copies.const.js";

const BOOLEAN_PREFIXES = ["is", "has", "should", "can"];

const NO_I_PREFIX = { regex: "^I[A-Z]", match: false };

/**
 * `IS_SERVER` already carries its prefix. `dynamicParams` (Next.js) and
 * `asChild` (shadcn) are names a library chose.
 */
const EXEMPT_BOOLEANS = {
  regex: "^((IS|HAS|SHOULD|CAN)_[A-Z0-9_]+|dynamicParams|asChild)$",
  match: false,
};

/**
 * A selector with a `filter` outranks every selector without one, so selectors
 * that must beat the boolean rule need a filter too.
 */
const ANY_NAME = { regex: ".", match: true };

const RULES = [
  { selector: "typeLike", format: ["PascalCase"] },
  { selector: "typeAlias", format: ["PascalCase"], custom: NO_I_PREFIX },
  {
    selector: "variable",
    format: ["camelCase", "PascalCase", "UPPER_CASE"],
  },
  { selector: "function", format: ["camelCase", "PascalCase"] },
  {
    selector: [
      "variable",
      "parameter",
      "typeProperty",
      "classProperty",
      "parameterProperty",
    ],
    types: ["boolean"],
    format: ["PascalCase"],
    prefix: BOOLEAN_PREFIXES,
    filter: EXEMPT_BOOLEANS,
  },
  // A destructured name is chosen where the property is declared, not here.
  {
    selector: ["variable", "parameter"],
    modifiers: ["destructured"],
    format: null,
  },
  {
    selector: ["variable", "parameter"],
    modifiers: ["destructured"],
    types: ["boolean"],
    format: null,
    filter: ANY_NAME,
  },
];

const INTERFACE = {
  selector: "interface",
  format: ["PascalCase"],
  custom: NO_I_PREFIX,
};

/** In a component file the interface is the component's props. */
const PROPS_INTERFACE = { ...INTERFACE, suffix: ["Props"] };

const CONSTANTS = [
  {
    selector: "variable",
    modifiers: ["const", "global"],
    format: ["UPPER_CASE"],
  },
  {
    selector: "variable",
    modifiers: ["const", "global"],
    types: ["boolean"],
    format: ["UPPER_CASE"],
    prefix: BOOLEAN_PREFIXES.map((prefix) => `${prefix.toUpperCase()}_`),
    filter: ANY_NAME,
  },
];

/**
 * @param {object[]} options
 * @returns {import("eslint").Linter.RulesRecord}
 */
const namingConvention = (options) => ({
  "@typescript-eslint/naming-convention": ["error", ...options],
});

/** Identifier names (plan.md section 3.3). Booleans need type information. */
export default defineConfig(
  {
    files: ["{apps,packages}/**/*.{ts,tsx}"],
    plugins: { "@typescript-eslint": tseslint.plugin },
    languageOptions: {
      parserOptions: { projectService: true },
    },
    rules: namingConvention([...RULES, INTERFACE]),
  },
  {
    files: ["{apps,packages}/**/*.tsx"],
    // Providers and contexts also declare the value they provide.
    ignores: ["**/*-{context,provider}.tsx", "**/*.test.tsx"],
    rules: namingConvention([...RULES, PROPS_INTERFACE]),
  },
  {
    files: ["{apps,packages}/**/*.const.ts"],
    rules: namingConvention([...RULES, INTERFACE, ...CONSTANTS]),
  },
  {
    files: [SHADCN_COPIES],
    rules: { "@typescript-eslint/naming-convention": "off" },
  },
);
