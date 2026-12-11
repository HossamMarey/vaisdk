/**
 * The names Tailwind and shadcn already use, given what they should mean here,
 * so a copied component comes out on brand with no edits. Appended to
 * `theme.css`.
 */
import type { DesignSystemState, Finding } from "@google/design.md/linter";

/** The `max-w-*` names that a spacing token of the same name takes over. */
const WIDTH_NAMES = ["xs", "sm", "md", "lg", "xl", "2xl", "3xl"];

/** Each of Tailwind's text sizes that shadcn uses, and the Brand type it is. */
const TEXT_SIZES = {
  xs: "label",
  sm: "body-sm",
  base: "body-md",
  lg: "heading-md",
};

/** Tailwind's font names for text, and the Brand type whose font each takes. */
const TEXT_FONTS = { sans: "body-md", heading: "heading-md" };

/** The Brand type whose font code is in, in either language. */
const CODE_TYPE = "code";

/** A Brand type's Arabic sibling is named with this. */
const ARABIC_SUFFIX = "-ar";

/** Type values by Brand type name, as the Tailwind theme export writes them. */
interface BrandType {
  fontFamily?: Record<string, string> | undefined;
  fontSize?: Record<string, string> | undefined;
  lineHeight?: Record<string, string> | undefined;
}

const toBlock = (selector: string, declarations: string[]) =>
  `${selector} {\n${declarations.map((line) => `  ${line}\n`).join("")}}\n`;

/** One error per Brand type these names need and DESIGN.md lacks. */
export const findMissingTailwindTypes = (
  designSystem: DesignSystemState,
): Finding[] => {
  const switching = [
    ...Object.values(TEXT_SIZES),
    ...Object.values(TEXT_FONTS),
  ].flatMap((name) => [name, `${name}${ARABIC_SUFFIX}`]);

  return [...new Set([...switching, CODE_TYPE])]
    .filter((name) => {
      const type = designSystem.typography.get(name);

      return !type?.fontFamily || !type.fontSize || !type.lineHeight;
    })
    .map((name) => ({
      severity: "error",
      path: `typography.${name}`,
      message: `Tailwind's text sizes and fonts need the Brand type typography.${name}, with a fontFamily, fontSize and lineHeight.`,
    }));
};

/** The variables that differ between Arabic and everything else. */
const toTypeDeclarations = (type: BrandType, suffix: string) => [
  ...Object.entries(TEXT_FONTS).map(
    ([name, token]) =>
      `--font-${name}: ${type.fontFamily?.[`${token}${suffix}`]};`,
  ),
  ...Object.entries(TEXT_SIZES).flatMap(([name, token]) => [
    `--text-${name}: ${type.fontSize?.[`${token}${suffix}`]};`,
    `--text-${name}--line-height: ${type.lineHeight?.[`${token}${suffix}`]};`,
  ]),
];

/**
 * `text-sm`, `font-sans` and friends as Brand type. They take the `-ar` values
 * by the nearest `lang`, as `rtl:` goes, so English inside Arabic keeps the
 * Latin ones, and the reverse. Expects a design system that
 * `findMissingTailwindTypes` has nothing to say about.
 */
export const generateTypeNamesCss = (type: BrandType): string => {
  const latin = toTypeDeclarations(type, "");

  return [
    toBlock("@theme", [
      ...latin,
      `--font-mono: ${type.fontFamily?.[CODE_TYPE]};`,
    ]),
    // In a layer, so it beats the theme's own values on `<html>`.
    [
      "@layer base {",
      toBlock(
        ":where([lang]:lang(ar))",
        toTypeDeclarations(type, ARABIC_SUFFIX),
      ),
      toBlock(":where([lang]:not(:lang(ar)))", latin),
      "}\n",
    ].join("\n"),
  ].join("\n");
};

/**
 * Gives `max-w-sm` and friends Tailwind's own widths back. Tailwind reads
 * `--max-width-*` before `--spacing-*`, so `p-sm` and `w-sm` stay Brand
 * spacing.
 */
export const generateWidthsCss = (): string =>
  toBlock(
    "@theme inline",
    WIDTH_NAMES.map((name) => `--max-width-${name}: var(--container-${name});`),
  );
