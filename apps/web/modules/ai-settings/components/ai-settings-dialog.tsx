"use client";

import { Settings } from "lucide-react";
import { useRef } from "react";

import { AI_SETTINGS_COPY } from "@sahm/i18n";

import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { Button } from "@/common/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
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
  const settings = useAiSettingsStore((state) => state.settings);
  const isOpen = useAiSettingsStore((state) => state.isDialogOpen);
  const saveSettings = useAiSettingsStore((state) => state.saveSettings);
  const setIsOpen = useAiSettingsStore((state) => state.setIsDialogOpen);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<Element>(null);
  const copy = AI_SETTINGS_COPY[locale];

  const handleOpenChange = (isNextOpen: boolean) => {
    if (!isNextOpen && settings === null) {
      saveSettings({ mode: "demo" });
    }
    setIsOpen(isNextOpen);
  };

  const handleChooseDemo = () => {
    saveSettings({ mode: "demo" });
    setIsOpen(false);
  };

  /** Back to what opened the dialog, or to the settings button if that's gone. */
  const returnFocus = (event: Event) => {
    event.preventDefault();
    const opener = openerRef.current;
    const canReturn =
      opener instanceof HTMLElement &&
      opener !== document.body &&
      opener.isConnected;

    (canReturn ? opener : triggerRef.current)?.focus();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <IconTooltip label={copy.openLabel}>
        <DialogTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label={copy.openLabel}
            className="rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none"
          >
            <Settings className="size-lg" aria-hidden="true" />
          </Button>
        </DialogTrigger>
      </IconTooltip>
      <DialogContent
        closeLabel={copy.closeLabel}
        className="max-h-5/6 gap-md overflow-y-auto border border-border bg-surface-elevated p-xl text-base text-on-surface shadow-lg ring-0 sm:max-w-message-max-width"
        // Focus hasn't moved into the dialog yet, so this is what opened it.
        onOpenAutoFocus={() => {
          openerRef.current = document.activeElement;
        }}
        onCloseAutoFocus={returnFocus}
      >
        <DialogHeader className="gap-sm">
          <DialogTitle className="pe-2xl font-display text-lg font-semibold rtl:font-display-ar">
            {copy.title}
          </DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        <ApiKeyForm
          locale={locale}
          onSaved={() => setIsOpen(false)}
          onChooseDemo={handleChooseDemo}
        />
      </DialogContent>
    </Dialog>
  );
};
