"use client";

import { findModel } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";

import { useAiSettingsStore } from "../store/ai-settings-provider";
import { EffortPicker } from "./effort-picker";
import { ModelPicker } from "./model-picker";

interface ModelEffortPickersProps {
  locale: Locale;
}

/** Shows the Model (and Effort, when supported) pickers by the composer in Live mode. */
export const ModelEffortPickers = ({ locale }: ModelEffortPickersProps) => {
  const settings = useAiSettingsStore((state) => state.settings);
  const isLoaded = useAiSettingsStore((state) => state.isLoaded);
  const isModelPickerOpen = useAiSettingsStore(
    (state) => state.isModelPickerOpen,
  );
  const setModel = useAiSettingsStore((state) => state.setModel);
  const setEffort = useAiSettingsStore((state) => state.setEffort);
  const setIsModelPickerOpen = useAiSettingsStore(
    (state) => state.setIsModelPickerOpen,
  );
  const setIsDialogOpen = useAiSettingsStore((state) => state.setIsDialogOpen);

  if (!isLoaded || settings?.mode !== "live") {
    return null;
  }
  const currentModel = findModel(settings.provider, settings.model);

  if (!currentModel) {
    return null;
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-xs">
      <ModelPicker
        locale={locale}
        providerId={settings.provider}
        selectedModel={currentModel}
        isOpen={isModelPickerOpen}
        onOpenChange={setIsModelPickerOpen}
        onSelectModel={setModel}
        onOpenSettings={() => setIsDialogOpen(true)}
      />
      {currentModel.isReasoning ? (
        <EffortPicker
          locale={locale}
          effort={settings.effort}
          onSelectEffort={setEffort}
        />
      ) : null}
    </div>
  );
};
