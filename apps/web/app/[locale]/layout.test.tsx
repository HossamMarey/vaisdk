import { RadioGroup } from "radix-ui";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import LocaleLayout from "./layout";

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

    expect(markup).toContain(`<html lang="${locale}" dir="${direction}">`);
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

  it("loads the current brand fonts stylesheet in <head>", async () => {
    const markup = await renderLayout("en");

    expect(markup).toContain("https://fonts.googleapis.com/css2?family=");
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
