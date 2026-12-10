export type ContrastRating = "AAA" | "AA" | "AA-large" | "fail";

interface RgbChannels {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
}

const SHORT_HEX_LENGTH = 3;
const FULL_HEX_LENGTH = 6;
const HEX_PATTERN = /^[0-9a-f]+$/i;

const parseHexRgb = (hex: string): RgbChannels => {
  const normalized = hex.trim().replace(/^#/, "");

  if (
    !HEX_PATTERN.test(normalized) ||
    (normalized.length !== SHORT_HEX_LENGTH &&
      normalized.length !== FULL_HEX_LENGTH)
  ) {
    throw new Error(`Invalid hex color: "${hex}"`);
  }

  const expanded =
    normalized.length === SHORT_HEX_LENGTH
      ? [...normalized].map((char) => `${char}${char}`).join("")
      : normalized;

  return {
    red: Number.parseInt(expanded.slice(0, 2), 16),
    green: Number.parseInt(expanded.slice(2, 4), 16),
    blue: Number.parseInt(expanded.slice(4, 6), 16),
  };
};

const linearizeChannel = (channel: number): number => {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
};

/** Computes WCAG 2.1 relative luminance (0 for black, 1 for white). */
export const getRelativeLuminance = (hex: string): number => {
  const { red, green, blue } = parseHexRgb(hex);
  return (
    0.2126 * linearizeChannel(red) +
    0.7152 * linearizeChannel(green) +
    0.0722 * linearizeChannel(blue)
  );
};

/** Computes the WCAG 2.1 contrast ratio between two hex colors (1 to 21). */
export const getContrastRatio = (
  foregroundHex: string,
  backgroundHex: string,
): number => {
  const lumA = getRelativeLuminance(foregroundHex);
  const lumB = getRelativeLuminance(backgroundHex);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);

  return (lighter + 0.05) / (darker + 0.05);
};

/** Classifies a WCAG 2.1 contrast ratio for normal and large text. */
export const getContrastRating = (ratio: number): ContrastRating => {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA-large";
  return "fail";
};

/** Formats a numeric contrast ratio as `X.XX:1`. */
export const formatContrastRatio = (ratio: number): string =>
  `${ratio.toFixed(2)}:1`;
