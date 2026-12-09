export const LOCALES = ["en", "ar"] as const;

export type Locale = (typeof LOCALES)[number];

export const LOCALE_DIRECTIONS = {
  en: "ltr",
  ar: "rtl",
} as const satisfies Record<Locale, "ltr" | "rtl">;
