// @vitest-environment jsdom
/** Which pages count visits. What the script does is tested in a browser. */
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import LocaleLayout from "./layout";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

/** The layout is the whole `<html>`, so it takes the document's place. */
const renderPage = async (locale: string) =>
  render(
    await LocaleLayout({
      children: <main />,
      params: Promise.resolve({ locale }),
    }),
    { container: document as unknown as HTMLElement },
  );

const findAnalyticsScripts = () =>
  // The layout's own inline script has no address.
  [...document.querySelectorAll("script[src]")].map((script) =>
    script.getAttribute("src"),
  );

describe("visit counting", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    // The script and its queue outlive the page that added them.
    document.querySelectorAll("script").forEach((script) => script.remove());
    Reflect.deleteProperty(window, "va");
  });

  it.each(["en", "ar"])(
    "loads Vercel's script from Sahm's own address in /%s, on Vercel",
    async (locale) => {
      vi.stubEnv("VERCEL", "1");
      vi.stubEnv("NODE_ENV", "production");

      await renderPage(locale);

      expect(findAnalyticsScripts()).toEqual(["/_vercel/insights/script.js"]);
    },
  );

  it("loads nothing off Vercel, where there is no script to load", async () => {
    vi.stubEnv("VERCEL", undefined);
    vi.stubEnv("NODE_ENV", "production");

    await renderPage("en");

    expect(findAnalyticsScripts()).toEqual([]);
  });

  // `vercel env pull` sets VERCEL on a developer's machine too, and in
  // development the script comes from a host the policy blocks.
  it("loads nothing under `next dev`", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NODE_ENV", "development");

    await renderPage("en");

    expect(findAnalyticsScripts()).toEqual([]);
  });
});
