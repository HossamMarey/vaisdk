"use client";

import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";

import { MESSAGES } from "@sahm/i18n";

import { INTL_LOCALES, type Locale } from "@/config/locales.const";

import { LocaleContext } from "./locale-context";

interface LocaleProviderProps {
  locale: Locale;
  children: ReactNode;
}

/**
 * Shares the active UI locale with components that don't take it as a prop,
 * and its message catalogue with `useTranslations`.
 */
export const LocaleProvider = ({ locale, children }: LocaleProviderProps) => (
  <LocaleContext value={locale}>
    <NextIntlClientProvider
      locale={INTL_LOCALES[locale]}
      messages={MESSAGES[locale]}
    >
      {children}
    </NextIntlClientProvider>
  </LocaleContext>
);
