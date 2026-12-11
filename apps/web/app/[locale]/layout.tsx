import { Analytics } from "@vercel/analytics/next";
import "katex/dist/katex.min.css";
import type { Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { LocaleProvider } from "@/common/components/providers/locale-provider";
import { DirectionProvider } from "@/common/components/ui/direction";
import { TooltipProvider } from "@/common/components/ui/tooltip";
import { isLocale } from "@/common/utils/is-locale.util";
import { BRAND_FONTS } from "@/config/brand-fonts.const";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";

import "@/common/styles/globals.css";

interface LocaleLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

// Every page is rendered per request, because each needs the fresh nonce that
// `proxy.ts` puts in its Content-Security-Policy.
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  // Each font sets its family's variable on <html>, where the Brand theme
  // reads it, so Sahm itself serves every font the Brand tokens name.
  const fontVariables = Object.values(BRAND_FONTS)
    .map((font) => font.variable)
    .join(" ");
  // Only a deployment on Vercel serves the script that counts visits. Elsewhere
  // it's an error in the console, and under `next dev` it comes from a host the
  // Content-Security-Policy blocks.
  const shouldCountVisits =
    process.env.VERCEL === "1" && process.env.NODE_ENV === "production";

  return (
    <html
      lang={locale}
      dir={LOCALE_DIRECTIONS[locale]}
      className={fontVariables}
    >
      <body>
        <DirectionProvider dir={LOCALE_DIRECTIONS[locale]}>
          <TooltipProvider>
            <LocaleProvider locale={locale}>{children}</LocaleProvider>
          </TooltipProvider>
        </DirectionProvider>
        {shouldCountVisits ? <Analytics /> : null}
      </body>
    </html>
  );
}
