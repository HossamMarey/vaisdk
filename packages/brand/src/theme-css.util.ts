import {
  type DesignSystemState,
  serializeTailwindV4,
  TailwindV4EmitterHandler,
} from "@google/design.md/linter";

import { toFontFamilyVariable } from "./font-family-variable.util.ts";
import { GENERATED_HEADER } from "./generated-header.const.ts";
import { generateMotionCss } from "./motion-css.util.ts";
import { readMotionTokens } from "./motion-tokens.util.ts";
import {
  generateTypeNamesCss,
  generateWidthsCss,
} from "./tailwind-names-css.util.ts";

const DARK_SUFFIX = "-dark";

/**
 * Each `--font-*` family, as the variable an app may set, then the Brand name.
 * A host such as `next/font` sets the variable to the family and a fallback
 * fitted to its size, so a late font doesn't move the text. With none set, the
 * Brand name is used, as before.
 */
const withFontFamilyVariables = (css: string): string =>
  css.replaceAll(
    /^(\s*--font-(?!weight)[\w-]+: )"([^"]+)";/gm,
    (_, declaration: string, family: string) =>
      `${declaration}var(${toFontFamilyVariable(family)}, "${family}");`,
  );

/**
 * Under `.dark`, each color with a `-dark` Brand token takes that value under
 * its own variable, so `bg-success` and friends switch with the scheme.
 */
const toDarkBlock = (colors: Record<string, string>): string => {
  const declarations = Object.keys(colors).flatMap((name) => {
    const dark = colors[`${name}${DARK_SUFFIX}`];

    return dark ? [`  --color-${name}: ${dark};\n`] : [];
  });

  return `.dark {\n${declarations.join("")}}\n`;
};

/**
 * The design.md `css-tailwind` export (a Tailwind v4 `@theme` block), followed
 * by the colors' dark values, what Tailwind's own type and width names mean,
 * and the Motion tokens.
 */
export const generateThemeCss = (designSystem: DesignSystemState): string => {
  const result = new TailwindV4EmitterHandler().execute(designSystem);

  if (!result.success) {
    throw new Error(`Tailwind theme export failed: ${result.error.message}`);
  }

  const { theme } = result.data;

  return withFontFamilyVariables(
    [
      GENERATED_HEADER,
      `${serializeTailwindV4(theme).trimEnd()}\n`,
      toDarkBlock(theme.colors ?? {}),
      generateTypeNamesCss(theme),
      generateWidthsCss(),
      generateMotionCss(readMotionTokens(designSystem).tokens),
    ].join("\n"),
  );
};
