"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@/common/components/ui/field";
import { Switch } from "@/common/components/ui/switch";

import { useAiSettingsStore } from "../store/ai-settings-provider";

/** Turns the Mascot on or off, saved as soon as it's switched. */
export const MascotField = () => {
  const isEnabled = useAiSettingsStore((state) => state.mascotEnabled);
  const setIsEnabled = useAiSettingsStore((state) => state.setMascotEnabled);
  const id = useId();
  const descriptionId = useId();
  const t = useTranslations("aiSettings");

  return (
    <Field
      orientation="horizontal"
      className="gap-md pointer-coarse:min-h-touch-target"
    >
      <FieldContent className="gap-xs">
        <FieldLabel htmlFor={id} className="text-xs font-medium">
          {t("mascotLabel")}
        </FieldLabel>
        <FieldDescription id={descriptionId}>
          {t("mascotDescription")}
        </FieldDescription>
      </FieldContent>
      <Switch
        id={id}
        checked={isEnabled}
        onCheckedChange={setIsEnabled}
        aria-describedby={descriptionId}
      />
    </Field>
  );
};
