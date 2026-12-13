import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { config, proxy } from "./proxy";

const PAGES = ["/en", "/en/chat", "/en/brand", "/ar", "/ar/chat", "/ar/brand"];

const visit = (path: string) =>
  proxy(new NextRequest(new URL(path, "http://localhost")));

/** The policy a page is sent with, as directive name → its values. */
const readPolicy = (path = "/en/chat") => {
  const header = visit(path).headers.get("content-security-policy") ?? "";

  return Object.fromEntries(
    header
      .split(";")
      .map((directive) => directive.trim().split(/\s+/))
      .map(([name, ...values]) => [name, values]),
  );
};

describe("Content-Security-Policy", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(PAGES)("is sent with %s", (path) => {
    expect(unstable_doesMiddlewareMatch({ config, url: path })).toBe(true);
    expect(readPolicy(path)).toHaveProperty("default-src", ["'self'"]);
  });

  it("runs only Sahm's own scripts, and inline ones only with a nonce", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(readPolicy()["script-src"]).toEqual([
      "'self'",
      expect.stringMatching(/^'nonce-[A-Za-z0-9+/=]{16,}'$/),
    ]);
  });

  it("also allows eval under `next dev`, which React needs to debug", () => {
    vi.stubEnv("NODE_ENV", "development");

    expect(readPolicy()["script-src"]).toContain("'unsafe-eval'");
  });

  it("makes a new nonce for every request", () => {
    expect(readPolicy()["script-src"]).not.toEqual(readPolicy()["script-src"]);
  });

  it("lets the browser connect only to Sahm", () => {
    expect(readPolicy()["connect-src"]).toEqual(["'self'"]);
  });

  it("can't be shown inside another page's frame", () => {
    expect(readPolicy()["frame-ancestors"]).toEqual(["'none'"]);
  });

  it("lets no style or font load from outside Sahm, since the Brand fonts are served by Sahm itself", () => {
    const policy = readPolicy();

    expect(policy["style-src"]).not.toContain("https://fonts.googleapis.com");
    expect(policy["font-src"]).toEqual(["'self'"]);
  });

  // The brand page's `style` attributes, and the <style> tags Radix adds for
  // dialogs and menus, would be blocked without it.
  it("allows inline styles", () => {
    expect(readPolicy()["style-src"]).toContain("'unsafe-inline'");
  });

  it("hands the page the nonce, for the layout's own inline script", () => {
    const response = visit("/en/chat");
    const nonce = response.headers.get("x-middleware-request-x-nonce");

    expect(nonce).toBeTruthy();
    expect(response.headers.get("content-security-policy")).toContain(
      `'nonce-${nonce}'`,
    );
  });

  it("hands the page the same policy, so Next.js puts the nonce on its scripts", () => {
    const response = visit("/en/chat");

    // How `NextResponse.next` passes a changed request header on to the page.
    expect(
      response.headers.get("x-middleware-request-content-security-policy"),
    ).toBe(response.headers.get("content-security-policy"));
  });
});
