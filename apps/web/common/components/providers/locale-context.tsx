"use client";

import { createContext } from "react";

import { DEFAULT_LOCALE, type Locale } from "@/config/locales.const";

export const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Changes the UI locale on the client. `null` outside a `LocaleProvider`. */
export const SetLocaleContext = createContext<
  ((locale: Locale) => void) | null
>(null);
