import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const buildPolicy = (nonce: string) => {
  // React uses `eval` only in development, to rebuild server error stacks.
  const devEval =
    process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${devEval}`,
    // No nonce here: it would switch 'unsafe-inline' off, and with it `style`
    // attributes and the <style> tags that dialog and menu libraries add.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
};

export function proxy(request: NextRequest) {
  const policy = buildPolicy(btoa(crypto.randomUUID()));

  // Next.js reads the nonce from the request's policy and adds it to its scripts.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);

  return response;
}

export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico).*)"],
};
