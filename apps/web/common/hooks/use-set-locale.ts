"use client";

import { useContext } from "react";

import { SetLocaleContext } from "@/common/components/providers/locale-context";
import type { Locale } from "@/config/locales.const";

/** Switches the UI locale without a reload or a remount (ADR 0010). */
export const useSetLocale = (): ((locale: Locale) => void) => {
  const setLocale = useContext(SetLocaleContext);

  if (!setLocale) {
    throw new Error("useSetLocale needs a LocaleProvider above it");
  }

  return setLocale;
};
