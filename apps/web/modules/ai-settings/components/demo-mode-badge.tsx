"use client";

import { AI_SETTINGS_COPY } from "@sahm/i18n";

import { Button } from "@/common/components/ui/button";
import type { Locale } from "@/config/locales.const";

import { useAiSettings } from "../hooks/use-ai-settings";

interface DemoModeBadgeProps {
  locale: Locale;
}

/** Shows in the header in Demo mode only, alongside a button to connect a key. */
export const DemoModeBadge = ({ locale }: DemoModeBadgeProps) => {
  const { settings, isLoaded, openDialog } = useAiSettings();

  if (!isLoaded || settings?.mode !== "demo") {
    return null;
  }
  const copy = AI_SETTINGS_COPY[locale];

  return (
    <div className="flex flex-wrap items-center gap-xs">
      <span className="inline-flex items-center rounded-full border border-border bg-surface-muted px-sm py-xs font-label text-label leading-label text-on-surface-muted rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
        {copy.demoBadgeLabel}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={openDialog}
        className="rounded-full border-border bg-surface-elevated px-md font-label text-label leading-label text-primary hover:bg-accent hover:text-on-accent rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar motion-reduce:transition-none"
      >
        {copy.connectAiLabel}
      </Button>
    </div>
  );
};
