import { LOCALES, type Locale } from "@/config/locales.const";

/**
 * The address with its locale segment swapped (`/en/chat?q=1#a` becomes
 * `/ar/chat?q=1#a`). An address that doesn't start with a locale comes back
 * as it was.
 */
export const swapLocaleInUrl = (
  { pathname, search, hash }: Pick<Location, "pathname" | "search" | "hash">,
  locale: Locale,
): string => {
  const [, first, ...rest] = pathname.split("/");

  if (!LOCALES.some((known) => known === first)) {
    return pathname + search + hash;
  }

  return `/${[locale, ...rest].join("/")}${search}${hash}`;
};
