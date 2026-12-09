import { LOCALES } from "@/config/locales.const";
import type { Locale } from "@/config/locales.const";

export const isLocale = (value: string): value is Locale =>
  LOCALES.some((locale) => locale === value);
