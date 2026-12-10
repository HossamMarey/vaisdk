import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { tokens } from "@sahm/brand/tokens";

import { buildGoogleFontsUrl } from "@/common/utils/google-fonts.util";
import { isLocale } from "@/common/utils/is-locale.util";
import { LOCALE_DIRECTIONS, LOCALES } from "@/config/locales.const";

import "@/common/styles/globals.css";

interface LocaleLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export const dynamicParams = false;

export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const googleFontsUrl = buildGoogleFontsUrl(tokens.typography);

  return (
    <html lang={locale} dir={LOCALE_DIRECTIONS[locale]}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {googleFontsUrl ? (
          <link rel="stylesheet" href={googleFontsUrl} />
        ) : null}
      </head>
      <body>{children}</body>
    </html>
  );
}
