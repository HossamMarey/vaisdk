import { INTL_LOCALES, type Locale } from "@/config/locales.const";

/**
 * A number for the interface, in the UI locale's separators and with Western
 * digits (0–9) in both locales (see DECISIONS.md). Never use it on Answer
 * text, which is shown as the model wrote it.
 */
export const formatNumber = (
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions,
): string => new Intl.NumberFormat(INTL_LOCALES[locale], options).format(value);
