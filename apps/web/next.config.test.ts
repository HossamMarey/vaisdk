import {
  getRedirectUrl,
  unstable_getResponseFromNextConfig,
} from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";

import nextConfig from "./next.config";

const visit = (path: string) =>
  unstable_getResponseFromNextConfig({
    url: `http://localhost${path}`,
    nextConfig,
  });

describe("the site's root", () => {
  it("goes to the default UI locale", async () => {
    const response = await visit("/");

    expect(getRedirectUrl(response)).toBe("http://localhost/en");
    expect(response.status).toBe(307);
  });

  it.each(["/en", "/ar", "/ar/chat"])("leaves %s alone", async (path) => {
    expect(getRedirectUrl(await visit(path))).toBeNull();
  });
});
