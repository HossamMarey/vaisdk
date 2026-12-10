interface TypographyFontSpec {
  readonly fontFamily: string;
  readonly fontWeight: number;
}

/**
 * Builds a Google Fonts CSS2 stylesheet URL from the generated typography
 * tokens so swapping DESIGN.md loads the new brand's fonts with zero code edits.
 */
export const buildGoogleFontsUrl = (
  typography: Record<string, TypographyFontSpec>,
): string | null => {
  const weightsByFamily = new Map<string, Set<number>>();

  for (const spec of Object.values(typography)) {
    const family = spec.fontFamily.trim();
    if (!family) continue;

    let weights = weightsByFamily.get(family);
    if (!weights) {
      weights = new Set<number>();
      weightsByFamily.set(family, weights);
    }
    weights.add(spec.fontWeight);
  }

  if (weightsByFamily.size === 0) {
    return null;
  }

  const familyParams = [...weightsByFamily.entries()].map(
    ([family, weights]) => {
      const encodedFamily = encodeURIComponent(family).replaceAll("%20", "+");
      const sortedWeights = [...weights].sort((a, b) => a - b).join(";");
      return `family=${encodedFamily}:wght@${sortedWeights}`;
    },
  );

  return `https://fonts.googleapis.com/css2?${familyParams.join("&")}&display=swap`;
};
