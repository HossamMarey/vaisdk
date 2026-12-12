import * as googleFonts from "next/font/google";
import { describe, expect, it, vi } from "vitest";

import { toFontFamilyVariable } from "@sahm/brand/font-family-variable";
import { tokens } from "@sahm/brand/tokens";

import { BRAND_FONTS } from "./brand-fonts.const";

const brandFamilies = [
  ...new Set(Object.values(tokens.typography).map((type) => type.fontFamily)),
];

/** What `next/font` was asked for, by the Google family name it loads. */
const requests = new Map<string, unknown>([
  ["IBM Plex Sans", vi.mocked(googleFonts.IBM_Plex_Sans).mock.calls[0]?.[0]],
  [
    "IBM Plex Sans Arabic",
    vi.mocked(googleFonts.IBM_Plex_Sans_Arabic).mock.calls[0]?.[0],
  ],
  ["JetBrains Mono", vi.mocked(googleFonts.JetBrains_Mono).mock.calls[0]?.[0]],
]);

describe("the Brand fonts", () => {
  it("name the families this test knows how to check", () => {
    expect(brandFamilies.toSorted()).toEqual([...requests.keys()].toSorted());
  });

  it.each(brandFamilies)("load %s through next/font", (family) => {
    expect(BRAND_FONTS[family]).toBeDefined();
    expect(requests.get(family)).toBeDefined();
  });

  it.each(brandFamilies)(
    "serve every weight %s draws, and its own script",
    (family) => {
      const weights = new Set(
        Object.values(tokens.typography)
          .filter((type) => type.fontFamily === family)
          .map((type) => String(type.fontWeight)),
      );
      const request = requests.get(family) as
        { weight?: string[] | string; subsets: string[] } | undefined;
      const served = [request?.weight ?? []].flat();

      // A variable font has no weight list: it serves them all.
      if (served.length > 0) {
        for (const weight of weights) {
          expect(served).toContain(weight);
        }
      }

      expect(request?.subsets).toContain(
        family.includes("Arabic") ? "arabic" : "latin",
      );
    },
  );

  it.each(brandFamilies)(
    "set the variable the Brand CSS reads for %s",
    (family) => {
      expect(requests.get(family)).toMatchObject({
        variable: toFontFamilyVariable(family),
      });
    },
  );

  it("swap in from a fallback that fits, with no visible jump", () => {
    for (const family of brandFamilies) {
      expect(requests.get(family)).toMatchObject({
        display: "swap",
        adjustFontFallback: true,
      });
    }
  });
});
