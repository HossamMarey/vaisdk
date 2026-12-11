"use client";

import { useTranslations } from "next-intl";

import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";

import { useAiSettings } from "../hooks/use-ai-settings";

/** Shows in the header in Demo mode only, alongside a button to connect a key. */
export const DemoModeBadge = () => {
  const { settings, isLoaded, openDialog } = useAiSettings();
  const t = useTranslations("aiSettings");

  if (!isLoaded || settings?.mode !== "demo") {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-xs">
      {/* shadcn's fixed height clips an Arabic line, which is taller. */}
      <Badge
        variant="outline"
        className="h-auto bg-muted text-muted-foreground"
      >
        {t("demoBadgeLabel")}
      </Badge>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={openDialog}
        className="rounded-full border-border bg-surface-elevated px-md font-label text-label leading-label text-primary hover:bg-accent hover:text-on-accent rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar motion-reduce:transition-none"
      >
        {t("connectAiLabel")}
      </Button>
    </div>
  );
};
