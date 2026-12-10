"use client";

import { ChevronDown, Settings } from "lucide-react";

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
        <button
          type="button"
          aria-label={`${copy.modelLabel}: ${selectedModel.name}`}
          className="inline-flex h-8 max-w-full min-w-0 cursor-pointer items-center gap-xs rounded-full border border-border bg-surface px-sm font-label text-label leading-label font-medium text-on-surface transition-colors duration-150 hover:bg-surface-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none aria-expanded:border-primary aria-expanded:bg-accent aria-expanded:text-on-accent sm:px-md rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar motion-reduce:transition-none"
        >
          <bdi dir="ltr" lang="en" className="truncate">
            {selectedModel.name}
          </bdi>
          <ChevronDown
            className="size-md shrink-0 text-on-surface-muted"
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start">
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
