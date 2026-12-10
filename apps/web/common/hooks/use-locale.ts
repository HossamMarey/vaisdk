"use client";

import { useContext } from "react";

import { LocaleContext } from "@/common/components/providers/locale-context";
import type { Locale } from "@/config/locales.const";

/** The active UI locale, defaulting to English outside `<LocaleProvider>`. */
export const useLocale = (): Locale => useContext(LocaleContext);
