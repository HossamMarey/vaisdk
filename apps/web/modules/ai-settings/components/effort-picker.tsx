"use client";

import { ChevronDown, Gauge } from "lucide-react";

import { AI_SETTINGS_COPY } from "@sahm/i18n";
import { EFFORTS } from "@sahm/shared";
import type { Effort } from "@sahm/shared";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/common/components/ui/dropdown-menu";
import type { Locale } from "@/config/locales.const";

interface EffortPickerProps {
  locale: Locale;
  effort: Effort;
  onSelectEffort: (effort: Effort) => void;
}

const isEffort = (value: string): value is Effort =>
  (EFFORTS as readonly string[]).includes(value);

/** Compact menu for choosing Low, Medium or High Effort on reasoning Models. */
export const EffortPicker = ({
  locale,
  effort,
  onSelectEffort,
}: EffortPickerProps) => {
  const copy = AI_SETTINGS_COPY[locale];
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <DropdownMenu dir={dir}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${copy.effortLabel}: ${copy.efforts[effort]}`}
          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-xs rounded-full border border-border bg-surface px-sm font-label text-label leading-label font-medium text-on-surface transition-colors duration-150 hover:bg-surface-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none aria-expanded:border-primary aria-expanded:bg-accent aria-expanded:text-on-accent sm:px-md rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar motion-reduce:transition-none"
        >
          <Gauge
            className="size-md shrink-0 text-on-surface-muted"
            aria-hidden="true"
          />
          <span>{copy.efforts[effort]}</span>
          <ChevronDown
            className="size-md shrink-0 text-on-surface-muted"
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start">
        <DropdownMenuLabel>{copy.effortLabel}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={effort}
          onValueChange={(value) => {
            if (isEffort(value)) {
              onSelectEffort(value);
            }
          }}
        >
          {EFFORTS.map((level) => (
            <DropdownMenuRadioItem key={level} value={level}>
              {copy.efforts[level]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
