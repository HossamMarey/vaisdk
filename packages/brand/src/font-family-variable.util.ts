/**
 * The variable an app sets to serve a Brand font with a fallback of its own. The
 * generated theme reads it, with the Brand name as the fallback. A file of its
 * own, with no imports, so an app can use it with no build pipeline.
 */
export const toFontFamilyVariable = (family: string): string =>
  `--font-family-${family
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "")}`;
