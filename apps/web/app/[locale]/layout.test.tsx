import { RadioGroup } from "radix-ui";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { tokens } from "@sahm/brand/tokens";

import LocaleLayout from "./layout";

// What `proxy.ts` hands the page for this request.
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-nonce": "this-request" }),
}));

const renderLayout = async (locale: string, children: ReactNode = <main />) =>
  renderToStaticMarkup(
    await LocaleLayout({
      children,
      params: Promise.resolve({ locale }),
    }),
  );

describe("[locale] layout", () => {
  it.each([
    ["en", "ltr"],
    ["ar", "rtl"],
  ])('sets lang="%s" and dir="%s" on <html>', async (locale, direction) => {
    const markup = await renderLayout(locale);

    expect(markup).toMatch(
      new RegExp(`<html lang="${locale}" dir="${direction}"[ >]`),
    );
  });

  // Radix goes left to right unless told otherwise, whatever `<html>` says,
  // so its arrow keys would run backwards in Arabic.
  it.each([
    ["en", "ltr"],
    ["ar", "rtl"],
  ])(
    "gives the menus and arrow keys in /%s the direction %s",
    async (locale, direction) => {
      const markup = await renderLayout(locale, <RadioGroup.Root />);

      expect(markup).toMatch(
        new RegExp(`<div role="radiogroup"[^>]* dir="${direction}"`),
      );
    },
  );

  // `next/font` serves the fonts from Sahm, and sets each family's variable on
  // <html>, where the Brand theme reads it.
  it.each(["en", "ar"])(
    "sets each Brand font's variable on <html> in /%s",
    async (locale) => {
      const markup = await renderLayout(locale);
      const classes = markup.match(/<html [^>]*class="([^"]*)"/)?.[1] ?? "";

      for (const family of new Set(
        Object.values(tokens.typography).map((type) => type.fontFamily),
      )) {
        expect(classes).toContain(`variable-${family.replaceAll(" ", "_")}`);
      }
    },
  );

  // It runs before the first paint, so a Mascot turned off is never seen.
  it("runs the Mascot preference script in <head>, with the request's nonce", async () => {
    const markup = await renderLayout("en");

    expect(markup).toMatch(
      /<head><script nonce="this-request">[^<]*mascotEnabled[^<]*<\/script><\/head>/,
    );
  });

  it("asks for no font from a Google host", async () => {
    const markup = await renderLayout("en");

    expect(markup).not.toContain("fonts.googleapis.com");
    expect(markup).not.toContain("fonts.gstatic.com");
    expect(markup).not.toContain('rel="stylesheet"');
  });

  it.each(["fr", "EN", "toString"])(
    "responds not found for the locale %s",
    async (locale) => {
      await expect(renderLayout(locale)).rejects.toThrow(
        "NEXT_HTTP_ERROR_FALLBACK;404",
      );
    },
  );
});
