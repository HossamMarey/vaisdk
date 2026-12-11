"use client";

import { Settings } from "lucide-react";

import { tokens } from "@sahm/brand/tokens";
import { AI_SETTINGS_COPY } from "@sahm/i18n";
import { PROVIDERS } from "@sahm/shared";
import type { ModelInfo, ProviderId } from "@sahm/shared";

import { FilledCopy } from "@/common/components/features/filled-copy";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/common/components/ui/dropdown-menu";
import type { Locale } from "@/config/locales.const";

import { PickerTrigger } from "./picker-trigger";

interface ModelPickerProps {
  locale: Locale;
  providerId: ProviderId;
  selectedModel: ModelInfo;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSelectModel: (modelId: string) => void;
  onOpenSettings: () => void;
}

/** Compact menu listing the current Provider's Models, plus a way to AI settings. */
export const ModelPicker = ({
  locale,
  providerId,
  selectedModel,
  isOpen,
  onOpenChange,
  onSelectModel,
  onOpenSettings,
}: ModelPickerProps) => {
  const copy = AI_SETTINGS_COPY[locale];
  const provider = PROVIDERS[providerId];
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <DropdownMenu dir={dir} open={isOpen} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <PickerTrigger
          aria-label={`${copy.modelLabel}: ${selectedModel.name}`}
          className="max-w-full min-w-0"
        >
          <bdi dir="ltr" lang="en" className="truncate">
            {selectedModel.name}
          </bdi>
        </PickerTrigger>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        sideOffset={tokens.spacing.sm}
        collisionPadding={tokens.spacing.sm}
        className="w-popover-width p-sm"
      >
        <DropdownMenuLabel>
          <FilledCopy template={copy.modelsHeading}>
            <bdi dir="ltr" lang="en">
              {provider.name}
            </bdi>
          </FilledCopy>
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={selectedModel.id}
          onValueChange={onSelectModel}
        >
          {provider.models.map((model) => (
            <DropdownMenuRadioItem key={model.id} value={model.id}>
              <bdi dir="ltr" lang="en">
                {model.name}
              </bdi>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onOpenSettings}>
          <Settings
            className="size-md shrink-0 text-on-surface-muted"
            aria-hidden="true"
          />
          <span>{copy.openLabel}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
