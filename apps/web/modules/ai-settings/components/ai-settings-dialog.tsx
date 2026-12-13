"use client";

import { useTranslations } from "next-intl";
import { Settings } from "lucide-react";
import { useRef } from "react";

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
import { Separator } from "@/common/components/ui/separator";

import { useAiSettingsStore } from "../store/ai-settings-provider";
import { ApiKeyForm } from "./api-key-form";
import { MascotField } from "./mascot-field";

interface AiSettingsDialogProps {
  /** Whether there is a Mascot to turn on and off. */
  hasMascot: boolean;
}

/** The settings button, and the dialog it opens. */
export const AiSettingsDialog = ({ hasMascot }: AiSettingsDialogProps) => {
  const settings = useAiSettingsStore((state) => state.settings);
  const isOpen = useAiSettingsStore((state) => state.isDialogOpen);
  const saveSettings = useAiSettingsStore((state) => state.saveSettings);
  const setIsOpen = useAiSettingsStore((state) => state.setIsDialogOpen);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<Element>(null);
  const t = useTranslations("aiSettings");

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
      <IconTooltip label={t("openLabel")}>
        <DialogTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label={t("openLabel")}
            className="rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none"
          >
            <Settings className="size-lg" aria-hidden="true" />
          </Button>
        </DialogTrigger>
      </IconTooltip>
      <DialogContent
        closeLabel={t("closeLabel")}
        className="max-h-5/6 gap-md overflow-y-auto border border-border bg-surface-elevated p-xl text-base text-on-surface shadow-lg ring-0 sm:max-w-message-max-width"
        // Focus hasn't moved into the dialog yet, so this is what opened it.
        onOpenAutoFocus={() => {
          openerRef.current = document.activeElement;
        }}
        onCloseAutoFocus={returnFocus}
      >
        <DialogHeader className="gap-sm">
          <DialogTitle className="pe-2xl font-display text-lg font-semibold rtl:font-display-ar">
            {t("title")}
          </DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <ApiKeyForm
          onSaved={() => setIsOpen(false)}
          onChooseDemo={handleChooseDemo}
        />
        {hasMascot ? (
          <>
            <Separator />
            <MascotField />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
