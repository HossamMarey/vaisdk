"use client";

import type { ReactNode } from "react";

import type { Locale } from "@/config/locales.const";

import { LocaleContext } from "./locale-context";

interface LocaleProviderProps {
  locale: Locale;
  children: ReactNode;
}

/** Shares the active UI locale with components that don't take it as a prop. */
export const LocaleProvider = ({ locale, children }: LocaleProviderProps) => (
  <LocaleContext value={locale}>{children}</LocaleContext>
);
