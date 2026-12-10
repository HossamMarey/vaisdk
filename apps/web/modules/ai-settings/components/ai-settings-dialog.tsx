"use client";

import { Settings } from "lucide-react";

import { AI_SETTINGS_COPY } from "@sahm/i18n";

import { Button } from "@/common/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/common/components/ui/dialog";
import type { Locale } from "@/config/locales.const";

import { useAiSettingsStore } from "../store/ai-settings-provider";
import { ApiKeyForm } from "./api-key-form";

interface AiSettingsDialogProps {
  locale: Locale;
}

/** The settings button, and the dialog it opens. */
export const AiSettingsDialog = ({ locale }: AiSettingsDialogProps) => {
  const isOpen = useAiSettingsStore((state) => state.isDialogOpen);
  const setIsOpen = useAiSettingsStore((state) => state.setIsDialogOpen);
  const copy = AI_SETTINGS_COPY[locale];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label={copy.openLabel}
          title={copy.openLabel}
          className="rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none"
        >
          <Settings className="size-lg" aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel={copy.closeLabel}>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{copy.description}</DialogDescription>
        <ApiKeyForm locale={locale} onSaved={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};
