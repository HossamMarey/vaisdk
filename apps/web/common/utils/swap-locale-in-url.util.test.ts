import { describe, expect, it } from "vitest";

import { swapLocaleInUrl } from "./swap-locale-in-url.util";

const at = (pathname: string, search = "", hash = "") => ({
  pathname,
  search,
  hash,
});

describe("swapLocaleInUrl", () => {
  it.each([
    [at("/en/chat"), "ar", "/ar/chat"],
    [at("/ar/chat", "?q=1", "#top"), "en", "/en/chat?q=1#top"],
    [at("/en"), "ar", "/ar"],
    [at("/en/"), "ar", "/ar/"],
    [at("/en/a/b"), "ar", "/ar/a/b"],
  ] as const)("%j with %s gives %s", (location, locale, expected) => {
    expect(swapLocaleInUrl(location, locale)).toBe(expected);
  });

  it("leaves an address that names no locale as it was", () => {
    expect(swapLocaleInUrl(at("/enchant/x", "?a=1"), "ar")).toBe(
      "/enchant/x?a=1",
    );
    expect(swapLocaleInUrl(at("/"), "ar")).toBe("/");
  });
});
