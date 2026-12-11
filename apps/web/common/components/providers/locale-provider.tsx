"use client";

import { NextIntlClientProvider } from "next-intl";
import {
  type ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
} from "react";

import { MESSAGES } from "@sahm/i18n";

import { DirectionProvider } from "@/common/components/ui/direction";
import { swapLocaleInUrl } from "@/common/utils/swap-locale-in-url.util";
import {
  INTL_LOCALES,
  LOCALE_DIRECTIONS,
  type Locale,
} from "@/config/locales.const";

import { LocaleContext, SetLocaleContext } from "./locale-context";

interface LocaleProviderProps {
  /** The locale the server rendered. The provider owns it from there. */
  locale: Locale;
  children: ReactNode;
}

/**
 * Shares the active UI locale with components that don't take it as a prop,
 * its message catalogue with `useTranslations`, and its direction with the
 * menus. It holds both catalogues, so `setLocale` swaps them, `<html lang
 * dir>` and the address without a reload or a remount (ADR 0010).
 *
 * Inside another `LocaleProvider` it does nothing, so a screen can carry its
 * own (tests render it alone) and still follow the layout's.
 */
export const LocaleProvider = ({ locale, children }: LocaleProviderProps) => {
  const isNested = useContext(SetLocaleContext) !== null;
  const [active, setActive] = useState(locale);
  const setLocale = useCallback((next: Locale) => {
    setActive(next);
    // Replace, so Back still leaves the page. The state is Next's own: its
    // router follows the new address and fetches nothing.
    window.history.replaceState(
      window.history.state,
      "",
      swapLocaleInUrl(window.location, next),
    );
  }, []);

  // The server renders `<html>` in the requested locale; after a switch this
  // keeps it in step, before the next paint.
  useLayoutEffect(() => {
    if (isNested) {
      return;
    }
    const root = document.documentElement;
    root.lang = active;
    root.dir = LOCALE_DIRECTIONS[active];
  }, [isNested, active]);

  if (isNested) {
    return children;
  }

  return (
    <SetLocaleContext value={setLocale}>
      <LocaleContext value={active}>
        <NextIntlClientProvider
          locale={INTL_LOCALES[active]}
          messages={MESSAGES[active]}
        >
          <DirectionProvider dir={LOCALE_DIRECTIONS[active]}>
            {children}
          </DirectionProvider>
        </NextIntlClientProvider>
      </LocaleContext>
    </SetLocaleContext>
  );
};
