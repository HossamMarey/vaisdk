// Brand token values as React Native takes them: plain pixel numbers.
import type {
  DesignSystemState,
  Finding,
  ResolvedDimension,
  ResolvedTypography,
} from "@google/design.md/linter";

const ROOT_FONT_SIZE = 16;

/** Drops the noise of floating point arithmetic, such as -0.9000000000000001. */
const round = (value: number) => Math.round(value * 1000) / 1000;

/**
 * A dimension in pixels. `em` and unitless values are multiples of `fontSize`.
 * Undefined when the unit has no fixed pixel size, such as `%`.
 */
export const toPixels = (
  { value, unit }: Pick<ResolvedDimension, "value" | "unit">,
  fontSize?: number,
): number | undefined => {
  if (unit === "px") return value;
  if (unit === "rem") return round(value * ROOT_FONT_SIZE);
  if ((unit === "em" || unit === "") && fontSize !== undefined) {
    return round(value * fontSize);
  }
  return undefined;
};

export const toNativeTypography = ({
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  letterSpacing,
}: ResolvedTypography) => {
  const size = fontSize && toPixels(fontSize);

  // `JSON.stringify` leaves out whichever of these the token does not set.
  return {
    fontFamily,
    fontSize: size,
    fontWeight,
    lineHeight: lineHeight && toPixels(lineHeight, size),
    letterSpacing: letterSpacing && toPixels(letterSpacing, size),
  };
};

/** One error per size in a Brand token that cannot be turned into pixels. */
export const findUnconvertibleSizes = ({
  spacing,
  rounded,
  typography,
}: DesignSystemState): Finding[] => {
  /** Token path, its size, and the font size a relative unit multiplies. */
  const sizes: [string, ResolvedDimension, (number | undefined)?][] = [];

  for (const [group, tokens] of Object.entries({ spacing, rounded })) {
    for (const [name, size] of tokens) {
      sizes.push([`${group}.${name}`, size]);
    }
  }

  for (const [name, { fontSize, lineHeight, letterSpacing }] of typography) {
    const base = fontSize && toPixels(fontSize);

    if (fontSize) {
      sizes.push([`typography.${name}.fontSize`, fontSize]);
    }
    if (lineHeight) {
      sizes.push([`typography.${name}.lineHeight`, lineHeight, base]);
    }
    if (letterSpacing) {
      sizes.push([`typography.${name}.letterSpacing`, letterSpacing, base]);
    }
  }

  return sizes
    .filter(([, size, base]) => toPixels(size, base) === undefined)
    .map(([path, { value, unit }]) => ({
      severity: "error",
      path,
      message: `The React Native tokens need a size in pixels, and ${value}${unit} has none. Use px or rem.`,
    }));
};
