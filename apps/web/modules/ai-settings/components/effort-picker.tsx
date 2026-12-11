"use client";

import { useTranslations } from "next-intl";
import { Gauge } from "lucide-react";

import { tokens } from "@sahm/brand/tokens";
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

import { PickerTrigger } from "./picker-trigger";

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
  const t = useTranslations("aiSettings");
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <DropdownMenu dir={dir}>
      <DropdownMenuTrigger asChild>
        <PickerTrigger
          aria-label={`${t("effortLabel")}: ${t(`efforts.${effort}`)}`}
          className="shrink-0"
        >
          <Gauge
            className="size-md shrink-0 text-on-surface-muted"
            aria-hidden="true"
          />
          <span>{t(`efforts.${effort}`)}</span>
        </PickerTrigger>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        sideOffset={tokens.spacing.sm}
        collisionPadding={tokens.spacing.sm}
        className="w-popover-width p-sm"
      >
        <DropdownMenuLabel>{t("effortLabel")}</DropdownMenuLabel>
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
              {t(`efforts.${level}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
