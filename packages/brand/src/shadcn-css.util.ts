import type { DesignSystemState, Finding } from "@google/design.md/linter";

import { GENERATED_HEADER } from "./generated-header.const.ts";
import {
  SHADCN_COLOR_VARIABLES,
  SHADCN_RADIUS_TOKEN,
} from "./shadcn-variables.const.ts";

const SCHEME_SUFFIXES = ["", "-dark"] as const;

const toBlock = (selector: string, declarations: string[]) =>
  `${selector} {\n${declarations.map((line) => `  ${line}\n`).join("")}}\n`;

/** One error per Brand token the shadcn variables need and DESIGN.md lacks. */
export const findMissingShadcnTokens = (
  designSystem: DesignSystemState,
): Finding[] => {
  const colorTokens = new Set(Object.values(SHADCN_COLOR_VARIABLES));
  const missing = SCHEME_SUFFIXES.flatMap((suffix) =>
    [...colorTokens].map((token) => `${token}${suffix}`),
  )
    .filter((token) => !designSystem.colors.has(token))
    .map((token) => `colors.${token}`);

  if (!designSystem.rounded.has(SHADCN_RADIUS_TOKEN)) {
    missing.push(`rounded.${SHADCN_RADIUS_TOKEN}`);
  }

  return missing.map((path) => ({
    severity: "error",
    path,
    message: `The shadcn variables need the Brand token ${path}, which is not defined.`,
  }));
};

/**
 * shadcn's CSS variables, filled from the Brand tokens: light tokens in
 * `:root`, their `-dark` siblings in `.dark`. Expects a design system that
 * `findMissingShadcnTokens` has nothing to say about.
 */
export const generateShadcnCss = (designSystem: DesignSystemState): string => {
  const variables = Object.entries(SHADCN_COLOR_VARIABLES);
  const colorsFor = (suffix: (typeof SCHEME_SUFFIXES)[number]) =>
    variables.map(
      ([variable, token]) =>
        `--${variable}: ${designSystem.colors.get(`${token}${suffix}`)?.hex};`,
    );

  const radius = designSystem.rounded.get(SHADCN_RADIUS_TOKEN);

  return [
    GENERATED_HEADER,
    toBlock(":root", [
      ...colorsFor(""),
      `--radius: ${radius?.value}${radius?.unit};`,
    ]),
    toBlock(".dark", colorsFor("-dark")),
    // Makes `bg-primary` and friends follow the variables, in both scopes.
    toBlock(
      "@theme inline",
      variables.map(([variable]) => `--color-${variable}: var(--${variable});`),
    ),
  ].join("\n");
};
