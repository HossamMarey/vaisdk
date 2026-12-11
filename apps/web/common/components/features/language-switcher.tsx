"use client";

import { Languages } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/common/components/ui/button";
import { useLocale } from "@/common/hooks/use-locale";
import { useSetLocale } from "@/common/hooks/use-set-locale";
import { LOCALE_NAMES, OTHER_LOCALES } from "@/config/locales.const";

/**
 * Switches the whole interface to the other language, in place: nothing
 * remounts, so an Answer still streaming keeps streaming (ADR 0010). It's
 * named after the language it switches to, in that language.
 */
export const LanguageSwitcher = () => {
  const locale = useLocale();
  const setLocale = useSetLocale();
  const t = useTranslations("app");
  const target = OTHER_LOCALES[locale];
  const name = LOCALE_NAMES[target];

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={t("switchLanguageLabel", { language: name })}
      onClick={() => setLocale(target)}
    >
      <Languages aria-hidden="true" />
      <span lang={target}>{name}</span>
    </Button>
  );
};
