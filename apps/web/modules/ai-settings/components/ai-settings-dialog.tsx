"use client";

import { Settings } from "lucide-react";
import { useRef } from "react";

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
  const settings = useAiSettingsStore((state) => state.settings);
  const isOpen = useAiSettingsStore((state) => state.isDialogOpen);
  const saveSettings = useAiSettingsStore((state) => state.saveSettings);
  const setIsOpen = useAiSettingsStore((state) => state.setIsDialogOpen);
  const triggerRef = useRef<HTMLButtonElement>(null);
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

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          ref={triggerRef}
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
      <DialogContent
        closeLabel={copy.closeLabel}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
        }}
      >
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{copy.description}</DialogDescription>
        <ApiKeyForm
          locale={locale}
          onSaved={() => setIsOpen(false)}
          onChooseDemo={handleChooseDemo}
        />
      </DialogContent>
    </Dialog>
  );
};
