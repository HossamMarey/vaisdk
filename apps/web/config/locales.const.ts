export const LOCALES = ["en", "ar"] as const;

export type Locale = (typeof LOCALES)[number];

/** The UI locale of a visitor whose URL doesn't name one. */
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_DIRECTIONS = {
  en: "ltr",
  ar: "rtl",
} as const satisfies Record<Locale, "ltr" | "rtl">;

/**
 * The locale tags the message formatter runs with. `-u-nu-latn` writes the
 * interface's numbers with Western digits (0�9) in Arabic too; plural rules
 * and separators still follow the language (see DECISIONS.md).
 */
export const INTL_LOCALES = {
  en: "en-u-nu-latn",
  ar: "ar-u-nu-latn",
} as const satisfies Record<Locale, string>;
