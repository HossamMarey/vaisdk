import {
  IBM_Plex_Sans,
  IBM_Plex_Sans_Arabic,
  JetBrains_Mono,
} from "next/font/google";

/*
 * One `next/font` loader per family in `typography` of DESIGN.md, so Sahm
 * serves the Brand fonts itself. Next.js reads each call at build time, so its
 * options must be written out here; `brand-fonts.const.test.ts` fails when a
 * family or weight in the Brand tokens is missing. Each `variable` is the one
 * the generated theme reads (`toFontFamilyVariable` in `@sahm/brand`).
 */
const latin = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  adjustFontFallback: true,
  variable: "--font-family-ibm-plex-sans",
});

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  adjustFontFallback: true,
  variable: "--font-family-ibm-plex-sans-arabic",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
  adjustFontFallback: true,
  variable: "--font-family-jetbrains-mono",
});

/** The loaded font of each Brand font family, by the family's name. */
export const BRAND_FONTS = {
  "IBM Plex Sans": latin,
  "IBM Plex Sans Arabic": arabic,
  "JetBrains Mono": mono,
} as const;
