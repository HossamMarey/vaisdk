import { notFound } from "next/navigation";
import type { ReactNode } from "react";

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

  return (
    <html lang={locale} dir={LOCALE_DIRECTIONS[locale]}>
      <body>{children}</body>
    </html>
  );
}
