"use client";

import { Search } from "lucide-react";

import { CHAT_COPY } from "@sahm/i18n";

import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { Button } from "@/common/components/ui/button";
import type { Locale } from "@/config/locales.const";

import type { Find } from "../services/find.service";

interface FindButtonProps {
  find: Find;
  locale: Locale;
}

/** The header's way into find, for those without the shortcut. */
export const FindButton = ({ find, locale }: FindButtonProps) => {
  const label = CHAT_COPY[locale].findLabel;

  return (
    <IconTooltip label={label}>
      <Button
        variant="ghost"
        size="icon-lg"
        type="button"
        aria-label={label}
        aria-keyshortcuts="Control+F Meta+F"
        // Not what has focus: a click doesn't focus a button in every browser.
        onClick={(event) => find.open(event.currentTarget)}
        className="rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none"
      >
        <Search className="size-lg" aria-hidden="true" />
      </Button>
    </IconTooltip>
  );
};
