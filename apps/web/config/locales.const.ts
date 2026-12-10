export const LOCALES = ["en", "ar"] as const;

export type Locale = (typeof LOCALES)[number];

/** The UI locale of a visitor whose URL doesn't name one. */
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_DIRECTIONS = {
  en: "ltr",
  ar: "rtl",
} as const satisfies Record<Locale, "ltr" | "rtl">;
