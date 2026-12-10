import { describe, expect, it } from "vitest";

import { buildGoogleFontsUrl } from "./google-fonts.util";

describe("buildGoogleFontsUrl", () => {
  it("builds a CSS2 URL with deduplicated families and sorted weights", () => {
    const url = buildGoogleFontsUrl({
      display: { fontFamily: "IBM Plex Sans", fontWeight: 600 },
      body: { fontFamily: "IBM Plex Sans", fontWeight: 400 },
      label: { fontFamily: "IBM Plex Sans", fontWeight: 500 },
      arabic: { fontFamily: "IBM Plex Sans Arabic", fontWeight: 400 },
      code: { fontFamily: "JetBrains Mono", fontWeight: 400 },
    });

    expect(url).toBe(
      "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Sans+Arabic:wght@400&family=JetBrains+Mono:wght@400&display=swap",
    );
  });

  it("handles a single bilingual family with multiple weights", () => {
    const url = buildGoogleFontsUrl({
      display: { fontFamily: "Readex Pro", fontWeight: 600 },
      body: { fontFamily: "Readex Pro", fontWeight: 300 },
      code: { fontFamily: "Fira Code", fontWeight: 400 },
    });

    expect(url).toBe(
      "https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;600&family=Fira+Code:wght@400&display=swap",
    );
  });

  it("returns null when no font families are present", () => {
    expect(buildGoogleFontsUrl({})).toBeNull();
  });
});
