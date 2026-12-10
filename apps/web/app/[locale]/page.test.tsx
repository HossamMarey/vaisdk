import { describe, expect, it } from "vitest";

import HomePage from "./page";

const visit = (locale: string) =>
  HomePage({ params: Promise.resolve({ locale }) });

describe("home page", () => {
  it.each(["en", "ar"])("redirects /%s to its chat", async (locale) => {
    await expect(visit(locale)).rejects.toMatchObject({
      digest: expect.stringContaining(`NEXT_REDIRECT;replace;/${locale}/chat;`),
    });
  });

  it("responds not found for a locale it doesn't have", async () => {
    await expect(visit("fr")).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });
});
