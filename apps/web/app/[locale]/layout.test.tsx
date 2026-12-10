import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import LocaleLayout from "./layout";

const renderLayout = async (locale: string) =>
  renderToStaticMarkup(
    await LocaleLayout({
      children: <main />,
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
