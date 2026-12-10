import { getContrastRatio } from "@sahm/shared";

import type {
  ColorGroupId,
  ColorGroupSection,
  ColorSwatchEntry,
  ComponentGroupEntry,
  ComponentStateVariant,
  ComponentTokenSpec,
  RadiusEntry,
  SpacingEntry,
  TypographyPairEntry,
  TypographyTokenSpec,
} from "../types/brand-guide.types";

const DARK_SUFFIX = "-dark";
const ARABIC_SUFFIX = "-ar";
const SCALE_STEP_MAX_PX = 48;
const PILL_RADIUS_THRESHOLD = 9999;

const GROUP_ORDER: readonly ColorGroupId[] = [
  "actions",
  "surfaces",
  "ink",
  "accents",
  "semantic",
  "codeAndDisabled",
  "other",
];

const COLOR_GROUP_MAP: Readonly<Record<string, ColorGroupId>> = {
  primary: "actions",
  "primary-hover": "actions",
  "primary-pressed": "actions",
  "on-primary": "actions",
  surface: "surfaces",
  "surface-elevated": "surfaces",
  "surface-muted": "surfaces",
  border: "surfaces",
  "on-surface": "ink",
  "on-surface-muted": "ink",
  accent: "accents",
  "on-accent": "accents",
  citation: "accents",
  "on-citation": "accents",
  success: "semantic",
  warning: "semantic",
  danger: "semantic",
  "code-bg": "codeAndDisabled",
  "on-code": "codeAndDisabled",
  "disabled-bg": "codeAndDisabled",
  "on-disabled": "codeAndDisabled",
};

const PAIRED_COLOR_MAP: Readonly<Record<string, string>> = {
  primary: "on-primary",
  "primary-hover": "on-primary",
  "primary-pressed": "on-primary",
  "on-primary": "primary",
  surface: "on-surface",
  "surface-elevated": "on-surface",
  "surface-muted": "on-surface",
  border: "surface",
  "on-surface": "surface",
  "on-surface-muted": "surface",
  accent: "on-accent",
  "on-accent": "accent",
  citation: "on-citation",
  "on-citation": "citation",
  success: "surface",
  warning: "surface",
  danger: "surface",
  "code-bg": "on-code",
  "on-code": "code-bg",
  "disabled-bg": "on-disabled",
  "on-disabled": "disabled-bg",
};

const TEXT_COLOR_TOKENS = new Set([
  "on-primary",
  "on-surface",
  "on-surface-muted",
  "on-accent",
  "on-citation",
  "on-code",
  "on-disabled",
  "success",
  "warning",
  "danger",
]);

const findPairedToken = (
  name: string,
  colors: Readonly<Record<string, string>>,
): string | null => {
  const mapped = PAIRED_COLOR_MAP[name];
  if (mapped && mapped in colors) return mapped;

  if (name.startsWith("on-")) {
    const base = name.slice(3);
    if (base in colors) return base;
    if (`${base}-bg` in colors) return `${base}-bg`;
  }

  const onSibling = `on-${name}`;
  if (onSibling in colors) return onSibling;

  return null;
};

const pickContrastingInk = (
  backgroundHex: string,
  colors: Readonly<Record<string, string>>,
): string | null => {
  const candidates = [colors["on-surface"], colors["on-surface-dark"]].filter(
    (value): value is string => typeof value === "string",
  );
  if (candidates.length === 0) return null;

  let bestInk = candidates[0] ?? null;
  let bestContrast = -1;
  for (const candidate of candidates) {
    const ratio = getContrastRatio(candidate, backgroundHex);
    if (ratio > bestContrast) {
      bestContrast = ratio;
      bestInk = candidate;
    }
  }
  return bestInk;
};

/** Groups all color tokens into light/dark pairs with WCAG contrast ratios. */
export const buildColorGroups = (
  colors: Readonly<Record<string, string>>,
): ColorGroupSection[] => {
  const byGroup = new Map<ColorGroupId, ColorSwatchEntry[]>();

  for (const [name, lightHex] of Object.entries(colors)) {
    if (name.endsWith(DARK_SUFFIX)) continue;

    const darkHex = colors[`${name}${DARK_SUFFIX}`] ?? null;
    const pairedTokenName = findPairedToken(name, colors);
    const lightPairHex = pairedTokenName
      ? (colors[pairedTokenName] ?? null)
      : null;
    const darkPairHex = pairedTokenName
      ? (colors[`${pairedTokenName}${DARK_SUFFIX}`] ?? null)
      : null;

    const isBorderToken = name === "border";
    const isTextToken = TEXT_COLOR_TOKENS.has(name) || name.startsWith("on-");

    const lightLabelHex = isBorderToken
      ? pickContrastingInk(lightHex, colors)
      : null;
    const darkLabelHex =
      isBorderToken && darkHex ? pickContrastingInk(darkHex, colors) : null;

    const lightContrast =
      !isBorderToken && lightPairHex
        ? getContrastRatio(lightHex, lightPairHex)
        : null;
    const darkContrast =
      !isBorderToken && darkHex && darkPairHex
        ? getContrastRatio(darkHex, darkPairHex)
        : null;

    const group = COLOR_GROUP_MAP[name] ?? "other";
    const entry: ColorSwatchEntry = {
      name,
      group,
      lightHex,
      darkHex,
      pairedTokenName,
      lightPairHex,
      darkPairHex,
      lightLabelHex,
      darkLabelHex,
      lightContrast,
      darkContrast,
      isTextToken,
      isBorderToken,
    };

    const list = byGroup.get(group);
    if (list) {
      list.push(entry);
    } else {
      byGroup.set(group, [entry]);
    }
  }

  return GROUP_ORDER.flatMap((id) => {
    const items = byGroup.get(id);
    return items && items.length > 0 ? [{ id, items }] : [];
  });
};

/** Pairs Latin typography tokens with their `-ar` Arabic siblings. */
export const buildTypographyPairs = (
  typography: Readonly<Record<string, TypographyTokenSpec>>,
): TypographyPairEntry[] => {
  const pairs: TypographyPairEntry[] = [];
  const consumed = new Set<string>();

  for (const [name, spec] of Object.entries(typography)) {
    if (name.endsWith(ARABIC_SUFFIX)) continue;

    const arabicName = `${name}${ARABIC_SUFFIX}`;
    const arabicSpec = typography[arabicName] ?? null;
    if (arabicSpec) consumed.add(arabicName);
    consumed.add(name);

    pairs.push({
      baseName: name,
      latinSpec: spec,
      arabicName: arabicSpec ? arabicName : null,
      arabicSpec,
      isMonospace: name === "code",
    });
  }

  for (const [name, spec] of Object.entries(typography)) {
    if (consumed.has(name)) continue;

    pairs.push({
      baseName: name,
      latinSpec: null,
      arabicName: name,
      arabicSpec: spec,
      isMonospace: false,
    });
  }

  return pairs;
};

/** Splits spacing tokens into scale steps vs layout proportions. */
export const buildSpacingEntries = (
  spacing: Readonly<Record<string, number>>,
): SpacingEntry[] =>
  Object.entries(spacing).map(([name, value]) => ({
    name,
    value,
    isLayoutDimension: value > SCALE_STEP_MAX_PX,
  }));

/** Maps radius tokens with pill detection. */
export const buildRadiusEntries = (
  rounded: Readonly<Record<string, number>>,
): RadiusEntry[] =>
  Object.entries(rounded).map(([name, value]) => ({
    name,
    value,
    isPill: value >= PILL_RADIUS_THRESHOLD,
  }));

const findBaseComponentName = (
  name: string,
  nameSet: ReadonlySet<string>,
): string | null => {
  let bestBase: string | null = null;
  for (const candidate of nameSet) {
    if (
      candidate !== name &&
      name.startsWith(`${candidate}-`) &&
      (bestBase === null || candidate.length > bestBase.length)
    ) {
      bestBase = candidate;
    }
  }
  return bestBase;
};

/** Groups any component state variant (`<base>-<state>`) under its base token. */
export const buildComponentGroups = (
  components: Readonly<Record<string, ComponentTokenSpec>>,
): ComponentGroupEntry[] => {
  const names = Object.keys(components);
  const nameSet = new Set(names);
  const statesByBase = new Map<string, ComponentStateVariant[]>();
  const baseNames: string[] = [];

  for (const name of names) {
    const token = components[name];
    if (!token) continue;

    const baseName = findBaseComponentName(name, nameSet);
    if (baseName) {
      const stateKey = name.slice(baseName.length + 1);
      const list = statesByBase.get(baseName);
      const variant: ComponentStateVariant = {
        name,
        stateKey,
        token,
      };
      if (list) {
        list.push(variant);
      } else {
        statesByBase.set(baseName, [variant]);
      }
    } else {
      baseNames.push(name);
    }
  }

  return baseNames.flatMap((baseName) => {
    const baseToken = components[baseName];
    if (!baseToken) return [];
    return [
      {
        baseName,
        baseToken,
        states: statesByBase.get(baseName) ?? [],
      },
    ];
  });
};

/**
 * Resolves a component's typography spec for the active locale.
 * Under Arabic (`ar`), maps the Latin typography spec to its `-ar` sibling
 * and forces zero letter-spacing so cursive ligatures stay connected.
 */
export const resolveComponentTypography = (
  spec: TypographyTokenSpec | undefined,
  locale: "en" | "ar",
  typography: Readonly<Record<string, TypographyTokenSpec>>,
  isMonospace = false,
): TypographyTokenSpec | undefined => {
  if (!spec || locale !== "ar" || isMonospace) {
    return spec;
  }

  const matchedKey = Object.entries(typography).find(
    ([key, candidate]) =>
      !key.endsWith(ARABIC_SUFFIX) &&
      candidate.fontFamily === spec.fontFamily &&
      candidate.fontSize === spec.fontSize &&
      candidate.fontWeight === spec.fontWeight &&
      candidate.lineHeight === spec.lineHeight &&
      candidate.letterSpacing === spec.letterSpacing,
  )?.[0];

  if (matchedKey) {
    const arabicSibling = typography[`${matchedKey}${ARABIC_SUFFIX}`];
    if (arabicSibling) {
      return { ...arabicSibling, letterSpacing: 0 };
    }
  }

  const fallbackArabic =
    typography[`body-md${ARABIC_SUFFIX}`] ??
    Object.entries(typography).find(([key]) =>
      key.endsWith(ARABIC_SUFFIX),
    )?.[1];

  return {
    ...spec,
    fontFamily: fallbackArabic?.fontFamily ?? spec.fontFamily,
    letterSpacing: 0,
  };
};
